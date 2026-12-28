import { describe, expect, it } from 'vitest';
import { apiAddress } from './address';

describe('apiAddress', () => {
  it('accepts https, without the slash at the end', () => {
    expect(apiAddress('https://api.example.com/', false)).toBe('https://api.example.com');
  });

  it('refuses to send passwords unencrypted from an app built for players', () => {
    expect(() => apiAddress('http://api.example.com', false)).toThrow('https');
    expect(() => apiAddress('http://192.168.1.20:8080', false)).toThrow('https');
    expect(() => apiAddress('http://localhost.example.com', false)).toThrow('https');
    expect(() => apiAddress('http://localhost@example.com', false)).toThrow();
  });

  it('lets a developer use the computer and its network', () => {
    expect(apiAddress('http://192.168.1.20:8080', true)).toBe('http://192.168.1.20:8080');
    expect(apiAddress('http://10.0.2.2:8080', false)).toBe('http://10.0.2.2:8080');
  });

  it('says so when it is not an address', () => {
    expect(() => apiAddress('api.example.com', true)).toThrow('not a web address');
  });
});
