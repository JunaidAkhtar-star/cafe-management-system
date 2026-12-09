import { Request, Response, NextFunction } from 'express';
import { User, UserRole } from '../models';
import { verifyToken } from '../utils/jwt';
import { ApiError } from '../utils/apiError';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatar?: string;
    branchId?: string;
  };
}

interface CachedAuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  branchId?: string;
  isActive: boolean;
  expiresAt: number;
}

const AUTH_CACHE_TTL_MS = 30_000;
const userCache = new Map<string, CachedAuthUser>();

export function invalidateUserAuthCache(userId: string) {
  userCache.delete(userId);
}

async function resolveAuthUser(userId: string): Promise<CachedAuthUser | null> {
  const cached = userCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  const user = await User.findById(userId)
    .select('name email role avatar branchId isActive')
    .lean();

  if (!user || !user.isActive) {
    userCache.delete(userId);
    return null;
  }

  const entry: CachedAuthUser = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    branchId: user.branchId,
    isActive: user.isActive,
    expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
  };
  userCache.set(userId, entry);
  return entry;
}

function extractToken(req: Request): string | null {
  if (req.cookies?.bnb_token) {
    return req.cookies.bnb_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

export async function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }

    const decoded = verifyToken(token);
    const user = await resolveAuthUser(decoded.userId);
    if (!user) {
      return next(new ApiError(401, 'Account not found or deactivated.'));
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      branchId: user.branchId,
    };
    next();
  } catch {
    next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
}

export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const decoded = verifyToken(token);
    const user = await resolveAuthUser(decoded.userId);
    if (user) {
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        branchId: user.branchId,
      };
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(', ')}`)
      );
    }
    next();
  };
}
