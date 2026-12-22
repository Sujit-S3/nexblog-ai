// Idempotent demo seed: creates an admin user + sample posts if absent.
// Usage: SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=... npm run seed
import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';
import dotenv from 'dotenv';
import User from '../models/user.model.js';
import Post from '../models/post.model.js';
dotenv.config();
const email = process.env.SEED_ADMIN_EMAIL;
const password = process.env.SEED_ADMIN_PASSWORD;
if (!process.env.MONGO || !email || !password) {
  console.error('Set MONGO, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD first.');
  process.exit(1);
}
await mongoose.connect(process.env.MONGO);
let admin = await User.findOne({ email });
if (!admin) {
  admin = await User.create({
    username: process.env.SEED_ADMIN_USERNAME || 'admin',
    email, password: bcryptjs.hashSync(password, 10), isAdmin: true,
  });
  console.log(`Created admin ${email}`);
} else if (!admin.isAdmin) { admin.isAdmin = true; await admin.save(); console.log('Promoted existing user to admin'); }
const samples = [
  { title: 'Welcome to NexBlog AI', category: 'general', content: '<p>Your AI-assisted blog is ready. Sign in, open the AI workspace, and draft your first article.</p>' },
  { title: 'Getting Started with the Knowledge Base', category: 'guide', content: '<p>Upload a PDF or paste text into the knowledge base, then ask the AI to write grounded in your documents.</p>' },
];
for (const s of samples) {
  const slug = s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!(await Post.exists({ slug }))) {
    await Post.create({ ...s, slug, userId: String(admin._id) });
    console.log(`Created post: ${s.title}`);
  }
}
await mongoose.disconnect();
console.log('Seed complete.');
