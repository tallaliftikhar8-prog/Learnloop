const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'instructor'], required: true },
  resetHash: String,
  resetExpires: Date
}, {
  timestamps: true,
  toJSON: {
    virtuals: true, versionKey: false,
    transform: (d, r) => { delete r._id; delete r.password; delete r.resetHash; delete r.resetExpires; }
  }
});

module.exports = mongoose.model('User', userSchema);
