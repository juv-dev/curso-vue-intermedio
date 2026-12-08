import type { InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import clientsApi from '@/api/clients-api';
import { Gender } from '@/clients/interfaces/client';

const echoHeaders = async (config: InternalAxiosRequestConfig) => ({
  data: { method: config.method, contentType: config.headers['Content-Type'], accept: config.headers['Accept'] },
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});

describe('clientsApi', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('should default to the local json-server with json headers', async () => {
    vi.stubEnv('VITE_API_URL', '');
    vi.resetModules();
    const { default: freshClientsApi } = await import('@/api/clients-api');

    expect(freshClientsApi.defaults.baseURL).toBe('http://localhost:3001');
    expect(freshClientsApi.defaults.headers['Content-Type']).toBe('application/json');
    expect(freshClientsApi.defaults.headers['Accept']).toBe('application/json');
  });

  it('should send json headers on PATCH requests', async () => {
    const { data } = await clientsApi.patch('/clients/1', {}, { adapter: echoHeaders });

    expect(data).toEqual({ method: 'patch', contentType: 'application/json', accept: 'application/json' });
  });

  it('should leave GET requests untouched', async () => {
    const { data } = await clientsApi.get('/clients', { adapter: echoHeaders });

    expect(data.method).toBe('get');
  });

  it('should reject when an earlier request interceptor fails', async () => {
    const id = clientsApi.interceptors.request.use(() => {
      throw new Error('interceptor failure');
    });

    await expect(clientsApi.get('/clients', { adapter: echoHeaders })).rejects.toThrow(
      'interceptor failure',
    );

    clientsApi.interceptors.request.eject(id);
  });

  it('should expose the gender values', () => {
    expect([Gender.Female, Gender.Male]).toEqual(['female', 'male']);
  });
});
