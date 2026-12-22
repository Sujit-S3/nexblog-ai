import mongoose from 'mongoose';
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    // Optional + sparse-unique: social-only users (Meta/Instagram) may have no email.
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    // Optional: social-only users have no password and cannot password-sign-in.
    password: { type: String },
    profilePicture: { type: String, default: 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png' },
    isAdmin: { type: Boolean, default: false },
    googleId: { type: String, unique: true, sparse: true },
    metaId: { type: String, unique: true, sparse: true },
    instagramId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);
userSchema.index({ isAdmin: 1, createdAt: -1 });
const User = mongoose.model('User', userSchema);
export default User;
