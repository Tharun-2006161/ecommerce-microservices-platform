import jwt from 'jsonwebtoken';
import { config } from '../config';
import { userRepository, CreateUserInput } from '../repositories/userRepository';
import { logger } from '../utils/logger';

export interface TokenPayload {
  sub: string;
  email: string;
  role: string;
}

export class AuthService {
  /**
   * Generates a JWT token for a user.
   * If the user doesn't exist, creates them first (OAuth mock flow).
   */
  async generateToken(input: CreateUserInput): Promise<string> {
    let user = await userRepository.findByEmail(input.email);

    if (!user) {
      logger.info({ email: input.email }, 'Creating new user');
      user = await userRepository.create(input);
    } else {
      logger.info({ email: input.email }, 'User found, generating token');
    }

    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });

    return token;
  }

  /**
   * Validates a JWT token and returns its claims.
   */
  async validateToken(
    token: string
  ): Promise<{ valid: boolean; claims?: TokenPayload; error?: string }> {
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as TokenPayload;

      // Verify user still exists
      const user = await userRepository.findById(decoded.sub);
      if (!user) {
        return { valid: false, error: 'User not found' };
      }

      return {
        valid: true,
        claims: {
          sub: decoded.sub,
          email: decoded.email,
          role: decoded.role,
        },
      };
    } catch (error: any) {
      logger.warn({ error: error.message }, 'Token validation failed');
      return { valid: false, error: error.message };
    }
  }
}

export const authService = new AuthService();
