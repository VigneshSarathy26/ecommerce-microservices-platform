const { InMemoryUserRepository } = require('../../src/repositories/userRepository');
const { UserService } = require('../../src/services/userService');

describe('UserService unit tests', () => {
  let userService;

  beforeEach(() => {
    const repository = new InMemoryUserRepository();
    userService = new UserService({ repository });
  });

  test('creates, retrieves, updates, and deletes a user', async () => {
    const created = await userService.createUser({
      email: 'John.Doe@Example.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1-555-0100',
    });

    expect(created.email).toBe('john.doe@example.com');
    expect(created.addresses).toEqual([]);

    const fetched = await userService.getUserById(created.id);
    expect(fetched.firstName).toBe('John');

    const updated = await userService.updateUser(created.id, { firstName: 'Johnny', status: 'inactive' });
    expect(updated.firstName).toBe('Johnny');
    expect(updated.status).toBe('inactive');

    const deleted = await userService.deleteUser(created.id);
    expect(deleted).toEqual({ deleted: true, id: created.id });

    await expect(userService.getUserById(created.id)).rejects.toMatchObject({ statusCode: 404 });
  });

  test('manages default address invariant when adding multiple addresses', async () => {
    const user = await userService.createUser({
      email: 'addr@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
    });

    const addr1 = await userService.addAddress(user.id, {
      label: 'Home',
      street: '10 Downing St',
      city: 'London',
      postalCode: 'SW1A 2AA',
      country: 'UK',
    });
    expect(addr1.isDefault).toBe(true);

    const addr2 = await userService.addAddress(user.id, {
      label: 'Office',
      street: '123 Tech Blvd',
      city: 'London',
      postalCode: 'EC1A 1BB',
      country: 'UK',
      isDefault: true,
    });
    expect(addr2.isDefault).toBe(true);

    const list = await userService.listAddresses(user.id);
    expect(list.find((a) => a.id === addr1.id).isDefault).toBe(false);
    expect(list.find((a) => a.id === addr2.id).isDefault).toBe(true);
  });
});
