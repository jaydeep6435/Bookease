import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import validator from 'validator';

const PASSWORD_SALT_ROUNDS = 12;

const hashPassword = (password) =>
  bcrypt.hash(password, PASSWORD_SALT_ROUNDS);

const containsPasswordField = (value) => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(containsPasswordField);
  }

  return Object.entries(value).some(
    ([key, nestedValue]) =>
      key === 'password' || containsPasswordField(nestedValue),
  );
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      unique: true,
      validate: {
        validator: (email) => validator.isEmail(email),
        message: 'email must be valid.',
      },
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      maxlength: 128,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      minlength: 7,
      maxlength: 32,
    },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_document, value) => {
        delete value.password;
        return value;
      },
    },
    toObject: {
      transform: (_document, value) => {
        delete value.password;
        return value;
      },
    },
  },
);

userSchema.pre('save', async function hashModifiedPassword() {
  if (this.isModified('password')) {
    this.password = await hashPassword(this.password);
  }
});

userSchema.pre('insertMany', async function hashInsertedPasswords(documents) {
  await Promise.all(
    documents.map(async (document) => {
      if (typeof document.password === 'string') {
        document.password = await hashPassword(document.password);
      }
    }),
  );
});

for (const operation of [
  'findOneAndUpdate',
  'findOneAndReplace',
  'updateOne',
  'updateMany',
  'replaceOne',
]) {
  userSchema.pre(operation, function rejectPasswordQueryUpdate() {
    if (containsPasswordField(this.getUpdate())) {
      throw new Error('Password changes must be saved through a User document.');
    }
  });
}

userSchema.pre('bulkWrite', async function rejectBulkPasswordWrites(operations) {
  if (containsPasswordField(operations)) {
    throw new Error('Password writes must use document save or insertMany.');
  }
});

userSchema.methods.comparePassword = async function comparePassword(password) {
  if (typeof password !== 'string' || typeof this.password !== 'string') {
    return false;
  }

  return bcrypt.compare(password, this.password);
};

export const User =
  mongoose.models.User || mongoose.model('User', userSchema);

export default User;
