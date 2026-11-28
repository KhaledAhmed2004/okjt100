import { redisClient } from '../../shared/redisClient';

const ONLINE_SET = 'presence:online';
const LAST_ACTIVE_KEY = (userId: string) => `presence:lastActive:${userId}`;
const USER_ROOMS_KEY = (userId: string) => `presence:userRooms:${userId}`;
const CONN_COUNT_KEY = (userId: string) => `presence:connCount:${userId}`;

export const setOnline = async (userId: string): Promise<void> => {
  try {
    await redisClient.sadd(ONLINE_SET, userId);
    await redisClient.set(LAST_ACTIVE_KEY(userId), String(Date.now()));
  } catch {}
};

export const setOffline = async (userId: string): Promise<void> => {
  try {
    await redisClient.srem(ONLINE_SET, userId);
    await redisClient.set(LAST_ACTIVE_KEY(userId), String(Date.now()));
  } catch {}
};

export const updateLastActive = async (userId: string): Promise<void> => {
  try {
    await redisClient.set(LAST_ACTIVE_KEY(userId), String(Date.now()));
  } catch {}
};

export const isOnline = async (userId: string): Promise<boolean> => {
  try {
    const result = await redisClient.sismember(ONLINE_SET, userId);
    return result === 1;
  } catch {
    return false;
  }
};

export const getLastActive = async (userId: string): Promise<number | undefined> => {
  try {
    const raw = await redisClient.get(LAST_ACTIVE_KEY(userId));
    if (raw === null) return undefined;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : undefined;
  } catch {
    return undefined;
  }
};

export const addUserRoom = async (userId: string, chatId: string): Promise<void> => {
  try {
    await redisClient.sadd(USER_ROOMS_KEY(userId), chatId);
  } catch {}
};

export const removeUserRoom = async (userId: string, chatId: string): Promise<void> => {
  try {
    await redisClient.srem(USER_ROOMS_KEY(userId), chatId);
  } catch {}
};

export const getUserRooms = async (userId: string): Promise<string[]> => {
  try {
    return await redisClient.smembers(USER_ROOMS_KEY(userId));
  } catch {
    return [];
  }
};

export const clearUserRooms = async (userId: string): Promise<void> => {
  try {
    await redisClient.del(USER_ROOMS_KEY(userId));
  } catch {}
};

export const incrConnCount = async (userId: string): Promise<number> => {
  try {
    return await redisClient.incr(CONN_COUNT_KEY(userId));
  } catch {
    return 1;
  }
};

export const decrConnCount = async (userId: string): Promise<number> => {
  try {
    const result = await redisClient.decr(CONN_COUNT_KEY(userId));
    if (result < 0) {
      await redisClient.set(CONN_COUNT_KEY(userId), '0');
      return 0;
    }
    return result;
  } catch {
    return 0;
  }
};

export const getConnCount = async (userId: string): Promise<number> => {
  try {
    const raw = await redisClient.get(CONN_COUNT_KEY(userId));
    if (raw === null) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  } catch {
    return 0;
  }
};
