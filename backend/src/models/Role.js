const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Role name is required'],
      trim: true,
      unique: true
    },
    slug: {
      type: String,
      required: [true, 'Role slug is required'],
      trim: true,
      lowercase: true,
      unique: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    permissions: {
      type: [String],
      default: []
    },
    isSystemRole: {
      type: Boolean,
      default: false
    },
    isProtected: {
      type: Boolean,
      default: false
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const Role = mongoose.model('Role', roleSchema);

module.exports = Role;
