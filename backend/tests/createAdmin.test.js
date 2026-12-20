import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  provisionAdmin,
  validateAdminInput,
} from '../scripts/createAdmin.js';

const testPassword = 'only-a-test-password';
const validInput = {
  name: 'Taylor Admin',
  email: 'Taylor.Admin@example.com',
  password: testPassword,
};

class FakeUserModel {
  static records = [];

  static async exists(query) {
    return (
      this.records.find((record) =>
        Object.entries(query).every(([key, value]) => record[key] === value),
      ) ?? null
    );
  }

  static findById(id) {
    return {
      select: async () => {
        const record = this.records.find((item) => item._id === id);
        if (!record) {
          return null;
        }

        return {
          ...record,
          comparePassword: async (password) =>
            record.passwordHash === `hashed:${password}`,
        };
      },
    };
  }

  constructor(user) {
    Object.assign(this, user);
  }

  async save() {
    const record = {
      _id: 'admin-user-id',
      name: this.name,
      email: this.email,
      role: this.role,
      passwordHash: `hashed:${this.password}`,
    };
    FakeUserModel.records.push(record);
    this._id = record._id;
    return this;
  }
}

beforeEach(() => {
  FakeUserModel.records = [];
});

describe('admin provisioning input validation', () => {
  it('normalizes name and email while preserving the password for hashing', () => {
    expect(validateAdminInput(validInput)).toEqual({
      name: 'Taylor Admin',
      email: 'taylor.admin@example.com',
      password: testPassword,
    });
  });

  it('rejects invalid names, emails, and password lengths with safe messages', () => {
    expect(() =>
      validateAdminInput({ ...validInput, name: 'A' }),
    ).toThrow('Admin name must be between 2 and 80 characters.');
    expect(() =>
      validateAdminInput({ ...validInput, email: 'not-an-email' }),
    ).toThrow('Enter a valid admin email address.');
    expect(() =>
      validateAdminInput({ ...validInput, password: 'short' }),
    ).toThrow('Admin password must be 8 to 128 characters and cannot be blank.');
  });
});

describe('admin provisioning safeguards', () => {
  it('creates an admin, stores no plaintext password, and verifies the saved hash', async () => {
    const admin = await provisionAdmin(validInput, FakeUserModel);

    expect(admin).toMatchObject({
      name: 'Taylor Admin',
      email: 'taylor.admin@example.com',
      role: 'admin',
    });
    expect(FakeUserModel.records).toHaveLength(1);
    expect(FakeUserModel.records[0].password).toBeUndefined();
    expect(FakeUserModel.records[0].passwordHash).not.toBe(testPassword);
    await expect(admin.comparePassword(testPassword)).resolves.toBe(true);
  });

  it('refuses to create another admin and leaves existing accounts untouched', async () => {
    FakeUserModel.records = [
      { _id: 'existing-admin', email: 'existing@example.com', role: 'admin' },
    ];

    await expect(
      provisionAdmin(validInput, FakeUserModel),
    ).rejects.toThrow('An admin account already exists.');
    expect(FakeUserModel.records).toHaveLength(1);
  });

  it('refuses to reuse an existing account email', async () => {
    FakeUserModel.records = [
      {
        _id: 'existing-customer',
        email: 'taylor.admin@example.com',
        role: 'customer',
      },
    ];

    await expect(
      provisionAdmin(validInput, FakeUserModel),
    ).rejects.toThrow('An account with this email already exists.');
    expect(FakeUserModel.records).toHaveLength(1);
  });
});
