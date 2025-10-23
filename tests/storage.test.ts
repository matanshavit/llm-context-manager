import { storage } from '@wxt-dev/storage';
import { describe, it, expect, beforeEach } from 'vitest';

describe('Storage', () => {
  beforeEach(async () => {
    // Reset storage before each test
    await storage.clear('local');
  });

  it('should store and retrieve values', async () => {
    await storage.setItem('local:testKey', 'testValue');
    const value = await storage.getItem('local:testKey');
    expect(value).toBe('testValue');
  });

  it('should handle missing keys', async () => {
    const value = await storage.getItem('local:nonexistent');
    expect(value).toBeNull();
  });
});
