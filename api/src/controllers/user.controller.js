import bcryptjs from 'bcryptjs';
import { errorHandler } from '../utils/error.js';
import User from '../models/user.model.js';
import Post from '../models/post.model.js';
import Comment from '../models/comment.model.js';
import KnowledgeDocument from '../models/knowledgeDocument.model.js';
import KnowledgeChunk from '../models/knowledgeChunk.model.js';
import AiLog from '../models/aiLog.model.js';
import AiMemory from '../models/aiMemory.model.js';
import AiWorkflow from '../models/aiWorkflow.model.js';
import { clearSession } from '../utils/authSession.js';

export const test = (req, res) => {
  res.json({ message: 'API is working!' });
};

export const updateUser = async (req, res, next) => {
  if (req.user.id !== req.params.userId) {
    return next(errorHandler(403, 'You are not allowed to update this user'));
  }
  if (req.body.password) {
    if (req.body.password.length < 6) {
      return next(errorHandler(400, 'Password must be at least 6 characters'));
    }
    req.body.password = bcryptjs.hashSync(req.body.password, 10);
  }
  if (req.body.username) {
    if (req.body.username.length < 7 || req.body.username.length > 20) {
      return next(
        errorHandler(400, 'Username must be between 7 and 20 characters')
      );
    }
    if (req.body.username.includes(' ')) {
      return next(errorHandler(400, 'Username cannot contain spaces'));
    }
    if (req.body.username !== req.body.username.toLowerCase()) {
      return next(errorHandler(400, 'Username must be lowercase'));
    }
    if (!req.body.username.match(/^[a-zA-Z0-9]+$/)) {
      return next(
        errorHandler(400, 'Username can only contain letters and numbers')
      );
    }
  }
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.params.userId,
      {
        $set: Object.fromEntries(
          ['username', 'email', 'profilePicture', 'password']
            .filter((k) => req.body[k] !== undefined)
            .map((k) => [k, req.body[k]])
        ),
      },
      { returnDocument: 'after' }
    );
    const { password, ...rest } = updatedUser._doc;
    res.status(200).json(rest);
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  if (!req.user.isAdmin && req.user.id !== req.params.userId) {
    return next(errorHandler(403, 'You are not allowed to delete this user'));
  }
  try {
    const userId = req.params.userId;
    // Delete everything tied to the account, matching the public
    // /data-deletion page: posts, comments, likes, knowledge base,
    // AI workflows/memory/logs, then the account record itself.
    const userPosts = await Post.find({ userId }).select('_id');
    const postIds = userPosts.map((p) => String(p._id));
    await Promise.all([
      Post.deleteMany({ userId }),
      Comment.deleteMany({ $or: [{ userId }, { postId: { $in: postIds } }] }),
      KnowledgeDocument.deleteMany({ userId }),
      KnowledgeChunk.deleteMany({ userId }),
      AiLog.deleteMany({ userId }),
      AiMemory.deleteMany({ userId }),
      AiWorkflow.deleteMany({ userId }),
    ]);
    // Remove the user's likes from other people's comments.
    await Comment.updateMany(
      { likes: userId },
      [{ $set: { likes: { $filter: { input: '$likes', cond: { $ne: ['$$this', userId] } } } } },
       { $set: { numberOfLikes: { $size: '$likes' } } }],
      { updatePipeline: true }
    );
    await User.findByIdAndDelete(userId);
    if (req.user.id === userId) clearSession(res);
    res.status(200).json('User has been deleted');
  } catch (error) {
    next(error);
  }
};

export const signout = (req, res, next) => {
  try {
    clearSession(res);
    res.status(200)
      .json('User has been signed out');
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req, res, next) => {
  if (!req.user.isAdmin) {
    return next(errorHandler(403, 'You are not allowed to see all users'));
  }
  try {
    const startIndex = parseInt(req.query.startIndex) || 0;
    const limit = parseInt(req.query.limit) || 9;
    const sortDirection = req.query.sort === 'asc' ? 1 : -1;

    const users = await User.find()
      .sort({ createdAt: sortDirection })
      .skip(startIndex)
      .limit(limit);

    const usersWithoutPassword = users.map((user) => {
      const { password, ...rest } = user._doc;
      return rest;
    });

    const totalUsers = await User.countDocuments();

    const now = new Date();

    const oneMonthAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      now.getDate()
    );
    const lastMonthUsers = await User.countDocuments({
      createdAt: { $gte: oneMonthAgo },
    });

    res.status(200).json({
      users: usersWithoutPassword,
      totalUsers,
      lastMonthUsers,
    });
  } catch (error) {
    next(error);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }
    // Public profile only: never expose email or provider IDs to other users.
    const { _id, username, profilePicture, isAdmin, createdAt } = user._doc;
    res.status(200).json({ _id, username, profilePicture, isAdmin, createdAt });
  } catch (error) {
    next(error);
  }
};
