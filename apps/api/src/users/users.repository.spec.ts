import { UsersRepository } from './users.repository.js';

describe('UsersRepository', () => {
  let repository: UsersRepository;

  beforeEach(() => {
    repository = new UsersRepository();
  });

  it('creates a user with an id, creation date and lowercase email', () => {
    const user = repository.create({
      name: 'Ana',
      email: 'Ana@Example.com',
      passwordHash: 'hash',
    });

    expect(user.id).toEqual(expect.any(String));
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.email).toBe('ana@example.com');
    expect(repository.findById(user.id)).toBe(user);
  });

  it('finds users by email regardless of case', () => {
    const user = repository.create({
      name: 'Ana',
      email: 'ana@example.com',
      passwordHash: 'hash',
    });

    expect(repository.findByEmail('ANA@example.COM')).toBe(user);
    expect(repository.findByEmail('other@example.com')).toBeUndefined();
  });
});
