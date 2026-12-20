import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createInterface, emitKeypressEvents } from 'node:readline';
import { createInterface as createPrompts } from 'node:readline/promises';
import validator from 'validator';
import {
  connectDB,
  disconnectDB,
  formatMongoConnectionError,
} from '../src/config/db.js';
import { User } from '../src/models/User.js';

class ProvisioningInputError extends Error {}

export const validateAdminInput = ({ name, email, password } = {}) => {
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    throw new ProvisioningInputError(
      'Admin name must be between 2 and 80 characters.',
    );
  }

  if (normalizedEmail.length > 254 || !validator.isEmail(normalizedEmail)) {
    throw new ProvisioningInputError('Enter a valid admin email address.');
  }

  if (
    typeof password !== 'string' ||
    password.trim() === '' ||
    password.length < 8 ||
    password.length > 128
  ) {
    throw new ProvisioningInputError(
      'Admin password must be 8 to 128 characters and cannot be blank.',
    );
  }

  return {
    name: normalizedName,
    email: normalizedEmail,
    password,
  };
};

export const provisionAdmin = async (input, UserModel = User) => {
  const adminInput = validateAdminInput(input);

  if (await UserModel.exists({ role: 'admin' })) {
    throw new ProvisioningInputError(
      'An admin account already exists. No accounts were changed.',
    );
  }

  if (await UserModel.exists({ email: adminInput.email })) {
    throw new ProvisioningInputError(
      'An account with this email already exists. No accounts were changed.',
    );
  }

  const admin = new UserModel({
    name: adminInput.name,
    email: adminInput.email,
    password: adminInput.password,
    role: 'admin',
  });
  await admin.save();

  const verifiedAdmin = await UserModel.findById(admin._id).select('+password');
  if (
    !verifiedAdmin ||
    verifiedAdmin.role !== 'admin' ||
    !(await verifiedAdmin.comparePassword(adminInput.password))
  ) {
    throw new Error('Admin account could not be verified after creation.');
  }

  return verifiedAdmin;
};

const readHiddenPassword = (prompt) =>
  new Promise((resolvePassword, rejectPassword) => {
    const input = process.stdin;
    const output = process.stdout;

    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      rejectPassword(
        new ProvisioningInputError(
          'Run this command in an interactive terminal to enter the admin password securely.',
        ),
      );
      return;
    }

    emitKeypressEvents(input);
    const wasRaw = input.isRaw;
    let password = '';

    const cleanup = () => {
      input.removeListener('keypress', onKeypress);
      input.setRawMode(wasRaw ?? false);
      input.pause();
    };

    const onKeypress = (character, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        cleanup();
        output.write('\n');
        rejectPassword(
          new ProvisioningInputError('Admin provisioning cancelled.'),
        );
        return;
      }

      if (key.name === 'return' || key.name === 'enter') {
        cleanup();
        output.write('\n');
        resolvePassword(password);
        return;
      }

      if (key.name === 'backspace') {
        password = Array.from(password).slice(0, -1).join('');
        output.write('\b \b');
        return;
      }

      if (!key.ctrl && !key.meta && character) {
        password += character;
        output.write('*');
      }
    };

    output.write(prompt);
    input.on('keypress', onKeypress);
    input.setRawMode(true);
    input.resume();
  });

const runProvisioning = async () => {
  let adminPassword = '';

  try {
    await connectDB();

    if (await User.exists({ role: 'admin' })) {
      throw new ProvisioningInputError(
        'An admin account already exists. No accounts were changed.',
      );
    }

    const prompts = createPrompts({
      input: process.stdin,
      output: process.stdout,
    });

    let name;
    let email;
    try {
      name = await prompts.question('Admin name: ');
      email = await prompts.question('Admin email: ');
    } finally {
      prompts.close();
    }

    adminPassword = await readHiddenPassword('Admin password: ');
    const confirmation = await readHiddenPassword('Confirm admin password: ');
    if (adminPassword !== confirmation) {
      throw new ProvisioningInputError('The password entries did not match.');
    }

    const admin = await provisionAdmin(
      { name, email, password: adminPassword },
      User,
    );
    console.info(`Admin account created and verified: ${admin.email}.`);
  } catch (error) {
    if (error instanceof ProvisioningInputError) {
      console.error(error.message);
    } else if (error?.code === 11000) {
      console.error(
        'An account with this email already exists. No existing account was changed.',
      );
    } else if (error?.cause) {
      console.error(formatMongoConnectionError(error, [adminPassword]));
    } else {
      console.error(
        'Admin provisioning failed. No credentials were written to the terminal.',
      );
    }
    process.exitCode = 1;
  } finally {
    adminPassword = '';
    try {
      await disconnectDB();
    } catch {
      console.error('MongoDB disconnect failed after admin provisioning.');
      process.exitCode = 1;
    }
  }
};

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await runProvisioning();
}
