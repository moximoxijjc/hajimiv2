import { describe, it, expect, beforeEach } from 'vitest';
import {
  validateEmail,
  validatePhone,
  validateInternationalPhone,
  validateWebsite,
  validateGithubToken,
  validateRequired,
  validateMinLength,
  validateMaxLength,
  validateDate,
  validateUrl,
  validateField,
  validateForm,
  isFormValid,
  createRealTimeValidator,
} from './validation';

describe('validation', () => {
  describe('validateEmail', () => {
    it('should return valid for correct email', () => {
      const result = validateEmail('test@example.com');
      expect(result.isValid).toBe(true);
    });

    it('should return valid for empty email (optional)', () => {
      const result = validateEmail('');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for email without @', () => {
      const result = validateEmail('testexample.com');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidEmail');
    });

    it('should return invalid for email without domain', () => {
      const result = validateEmail('test@');
      expect(result.isValid).toBe(false);
    });

    it('should return invalid for email without TLD', () => {
      const result = validateEmail('test@example');
      expect(result.isValid).toBe(false);
    });

    it('should accept valid complex emails', () => {
      const validEmails = [
        'user.name@example.com',
        'user+tag@example.com',
        'user@subdomain.example.com',
        'user@example.co.uk',
      ];

      validEmails.forEach(email => {
        const result = validateEmail(email);
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('validatePhone', () => {
    it('should return valid for correct Chinese phone number', () => {
      const result = validatePhone('13800138000');
      expect(result.isValid).toBe(true);
    });

    it('should return valid for empty phone (optional)', () => {
      const result = validatePhone('');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for incorrect phone format', () => {
      const result = validatePhone('1234567890');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidPhone');
    });

    it('should accept valid Chinese phone numbers', () => {
      const validPhones = [
        '13000000000',
        '13999999999',
        '15000000000',
        '18000000000',
        '19900000000',
      ];

      validPhones.forEach(phone => {
        const result = validatePhone(phone);
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('validateInternationalPhone', () => {
    it('should return valid for international phone format', () => {
      const result = validateInternationalPhone('+8613800138000');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for incorrect international format', () => {
      const result = validateInternationalPhone('13800138000');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidPhoneInternational');
    });
  });

  describe('validateWebsite', () => {
    it('should return valid for correct website URL', () => {
      const result = validateWebsite('https://example.com');
      expect(result.isValid).toBe(true);
    });

    it('should return valid for website without protocol', () => {
      const result = validateWebsite('example.com');
      expect(result.isValid).toBe(true);
    });

    it('should return valid for empty website (optional)', () => {
      const result = validateWebsite('');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for website without domain', () => {
      const result = validateWebsite('https://');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidWebsite');
    });
  });

  describe('validateGithubToken', () => {
    it('should return valid for correct GitHub token format', () => {
      const result = validateGithubToken('ghp_' + 'a'.repeat(36));
      expect(result.isValid).toBe(true);
    });

    it('should return valid for empty token (optional)', () => {
      const result = validateGithubToken('');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for short token', () => {
      const result = validateGithubToken('short');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidGithubToken');
    });
  });

  describe('validateRequired', () => {
    it('should return valid for non-empty string', () => {
      const result = validateRequired('test');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for empty string', () => {
      const result = validateRequired('');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.required');
    });

    it('should return invalid for whitespace-only string', () => {
      const result = validateRequired('   ');
      expect(result.isValid).toBe(false);
    });
  });

  describe('validateMinLength', () => {
    it('should return valid for string meeting minimum length', () => {
      const result = validateMinLength('hello', 3);
      expect(result.isValid).toBe(true);
    });

    it('should return valid for empty string (optional)', () => {
      const result = validateMinLength('', 3);
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for string below minimum length', () => {
      const result = validateMinLength('hi', 3);
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.minLength');
      expect(result.messageParams?.min).toBe(3);
    });
  });

  describe('validateMaxLength', () => {
    it('should return valid for string within maximum length', () => {
      const result = validateMaxLength('hello', 10);
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for string exceeding maximum length', () => {
      const result = validateMaxLength('hello world', 5);
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.maxLength');
    });
  });

  describe('validateDate', () => {
    it('should return valid for correct date format', () => {
      const result = validateDate('2024-01-15');
      expect(result.isValid).toBe(true);
    });

    it('should return valid for empty date (optional)', () => {
      const result = validateDate('');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for incorrect date format', () => {
      const result = validateDate('not-a-date');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidDate');
    });
  });

  describe('validateUrl', () => {
    it('should return valid for correct URL', () => {
      const result = validateUrl('https://example.com/path?query=value');
      expect(result.isValid).toBe(true);
    });

    it('should return valid for URL without protocol', () => {
      const result = validateUrl('example.com');
      expect(result.isValid).toBe(true);
    });

    it('should return invalid for malformed URL', () => {
      const result = validateUrl('not a url');
      expect(result.isValid).toBe(false);
      expect(result.messageKey).toBe('validation.invalidUrl');
    });
  });

  describe('validateField', () => {
    it('should validate required field', () => {
      const result = validateField('', { required: true });
      expect(result.isValid).toBe(false);
    });

    it('should validate min length', () => {
      const result = validateField('ab', { minLength: 3 });
      expect(result.isValid).toBe(false);
    });

    it('should validate max length', () => {
      const result = validateField('abcdef', { maxLength: 5 });
      expect(result.isValid).toBe(false);
    });

    it('should validate pattern', () => {
      const result = validateField('abc', { pattern: /^\d+$/ });
      expect(result.isValid).toBe(false);
    });

    it('should use custom validator', () => {
      const result = validateField('test', {
        custom: (value) => ({
          isValid: value === 'valid',
          message: 'Custom validation failed',
        }),
      });
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('Custom validation failed');
    });

    it('should return valid when all rules pass', () => {
      const result = validateField('test@example.com', {
        required: true,
        minLength: 5,
        maxLength: 100,
      });
      expect(result.isValid).toBe(true);
    });
  });

  describe('validateForm', () => {
    it('should validate all fields', () => {
      const values = {
        name: 'John',
        email: 'john@example.com',
        phone: '',
      };

      const rules = {
        name: { required: true },
        email: { required: true },
        phone: { required: false },
      };

      const results = validateForm(values, rules);

      expect(results.name.isValid).toBe(true);
      expect(results.email.isValid).toBe(true);
      expect(results.phone.isValid).toBe(true);
    });

    it('should detect invalid fields', () => {
      const values = {
        name: '',
        email: 'invalid-email',
        phone: '123',
      };

      const rules = {
        name: { required: true },
        email: { required: true },
        phone: { required: false },
      };

      const results = validateForm(values, rules);

      expect(results.name.isValid).toBe(false);
    });
  });

  describe('isFormValid', () => {
    it('should return true when all fields are valid', () => {
      const results = {
        field1: { isValid: true },
        field2: { isValid: true },
      };

      expect(isFormValid(results)).toBe(true);
    });

    it('should return false when any field is invalid', () => {
      const results = {
        field1: { isValid: true },
        field2: { isValid: false },
      };

      expect(isFormValid(results)).toBe(false);
    });
  });

  describe('createRealTimeValidator', () => {
    it('should not validate untouched fields', () => {
      const validator = createRealTimeValidator();
      const result = validator.validate('name', '', { required: true });

      expect(result.isValid).toBe(true);
      expect(result.touched).toBe(false);
    });

    it('should validate touched fields', () => {
      const validator = createRealTimeValidator();
      validator.touch('name');
      const result = validator.validate('name', '', { required: true });

      expect(result.isValid).toBe(false);
      expect(result.touched).toBe(true);
    });

    it('should track multiple touched fields', () => {
      const validator = createRealTimeValidator();
      validator.touch('name');
      validator.touch('email');

      expect(validator.isTouched('name')).toBe(true);
      expect(validator.isTouched('email')).toBe(true);
      expect(validator.isTouched('phone')).toBe(false);
    });

    it('should reset touched fields', () => {
      const validator = createRealTimeValidator();
      validator.touch('name');
      validator.touch('email');
      validator.reset();

      expect(validator.isTouched('name')).toBe(false);
      expect(validator.isTouched('email')).toBe(false);
    });
  });
});
