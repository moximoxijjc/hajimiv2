import { VALIDATION_CONSTANTS } from "@/constants";

export interface ValidationResult {
  isValid: boolean;
  message?: string;
  messageKey?: string;
  messageParams?: Record<string, any>;
}

export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: string) => ValidationResult;
}

export const validateEmail = (email: string): ValidationResult => {
  if (!email) {
    return { isValid: true };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return {
      isValid: false,
      messageKey: "validation.invalidEmail",
    };
  }
  
  const domainParts = email.split("@")[1]?.split(".");
  if (!domainParts || domainParts.length < 2 || domainParts[domainParts.length - 1].length < 2) {
    return {
      isValid: false,
      messageKey: "validation.invalidEmail",
    };
  }
  
  return { isValid: true };
};

export const validatePhone = (phone: string, international: boolean = false): ValidationResult => {
  if (!phone) {
    return { isValid: true };
  }
  
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, "");
  
  if (international) {
    const internationalRegex = /^\+[1-9]\d{6,14}$/;
    if (!internationalRegex.test(cleanPhone)) {
      return {
        isValid: false,
        messageKey: "validation.invalidPhoneInternational",
      };
    }
  } else {
    const chinesePhoneRegex = /^1[3-9]\d{9}$/;
    if (!chinesePhoneRegex.test(cleanPhone)) {
      return {
        isValid: false,
        messageKey: "validation.invalidPhone",
      };
    }
  }
  
  return { isValid: true };
};

export const validateInternationalPhone = (phone: string): ValidationResult => {
  return validatePhone(phone, true);
};

export const validateWebsite = (website: string): ValidationResult => {
  if (!website) {
    return { isValid: true };
  }
  
  try {
    const url = website.startsWith("http") ? website : `https://${website}`;
    const parsedUrl = new URL(url);
    
    if (!parsedUrl.hostname || !parsedUrl.hostname.includes(".")) {
      return {
        isValid: false,
        messageKey: "validation.invalidWebsite",
      };
    }
    
    return { isValid: true };
  } catch {
    return {
      isValid: false,
      messageKey: "validation.invalidWebsite",
    };
  }
};

export const validateGithubToken = (token: string): ValidationResult => {
  if (!token) {
    return { isValid: true };
  }
  
  if (token.length < VALIDATION_CONSTANTS.MIN_TOKEN_LENGTH) {
    return {
      isValid: false,
      messageKey: "validation.invalidGithubToken",
    };
  }
  
  const githubTokenPatterns = [
    /^ghp_[A-Za-z0-9_]{36,}$/,
    /^gho_[A-Za-z0-9_]{36,}$/,
    /^ghu_[A-Za-z0-9_]{36,}$/,
    /^ghs_[A-Za-z0-9_]{36,}$/,
    /^ghr_[A-Za-z0-9_]{36,}$/,
    /^github_pat_[A-Za-z0-9_]{22,}$/,
  ];
  
  const isValidFormat = githubTokenPatterns.some(pattern => pattern.test(token));
  
  if (!isValidFormat) {
    return {
      isValid: false,
      messageKey: "validation.invalidGithubToken",
    };
  }
  
  return { isValid: true };
};

export const validateRequired = (value: string): ValidationResult => {
  if (!value || value.trim().length === 0) {
    return {
      isValid: false,
      messageKey: "validation.required",
    };
  }
  return { isValid: true };
};

export const validateMinLength = (value: string, min: number): ValidationResult => {
  if (!value) {
    return { isValid: true };
  }
  
  if (value.length < min) {
    return {
      isValid: false,
      messageKey: "validation.minLength",
      messageParams: { min },
    };
  }
  return { isValid: true };
};

export const validateMaxLength = (value: string, max: number): ValidationResult => {
  if (!value) {
    return { isValid: true };
  }
  
  if (value.length > max) {
    return {
      isValid: false,
      messageKey: "validation.maxLength",
      messageParams: { max },
    };
  }
  return { isValid: true };
};

export const validateDate = (date: string): ValidationResult => {
  if (!date) {
    return { isValid: true };
  }
  
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    return {
      isValid: false,
      messageKey: "validation.invalidDate",
    };
  }
  
  return { isValid: true };
};

export const validateUrl = (url: string): ValidationResult => {
  if (!url) {
    return { isValid: true };
  }
  
  try {
    const parsedUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
    if (!parsedUrl.hostname) {
      return {
        isValid: false,
        messageKey: "validation.invalidUrl",
      };
    }
    return { isValid: true };
  } catch {
    return {
      isValid: false,
      messageKey: "validation.invalidUrl",
    };
  }
};

export const validateField = (value: string, rules: ValidationRule): ValidationResult => {
  if (rules.required) {
    const requiredResult = validateRequired(value);
    if (!requiredResult.isValid) {
      return requiredResult;
    }
  }
  
  if (rules.minLength !== undefined) {
    const minLengthResult = validateMinLength(value, rules.minLength);
    if (!minLengthResult.isValid) {
      return minLengthResult;
    }
  }
  
  if (rules.maxLength !== undefined) {
    const maxLengthResult = validateMaxLength(value, rules.maxLength);
    if (!maxLengthResult.isValid) {
      return maxLengthResult;
    }
  }
  
  if (rules.pattern && value) {
    if (!rules.pattern.test(value)) {
      return {
        isValid: false,
        messageKey: "validation.invalidFormat",
      };
    }
  }
  
  if (rules.custom) {
    return rules.custom(value);
  }
  
  return { isValid: true };
};

export const validateForm = (
  values: Record<string, string>,
  rules: Record<string, ValidationRule>
): Record<string, ValidationResult> => {
  const results: Record<string, ValidationResult> = {};
  
  for (const [field, fieldRules] of Object.entries(rules)) {
    results[field] = validateField(values[field] || "", fieldRules);
  }
  
  return results;
};

export const isFormValid = (validationResults: Record<string, ValidationResult>): boolean => {
  return Object.values(validationResults).every(result => result.isValid);
};

export interface RealTimeValidationResult {
  isValid: boolean;
  message?: string;
  messageKey?: string;
  messageParams?: Record<string, any>;
  touched: boolean;
}

export const createRealTimeValidator = () => {
  const touchedFields = new Set<string>();
  
  const touch = (fieldName: string) => {
    touchedFields.add(fieldName);
  };
  
  const isTouched = (fieldName: string): boolean => {
    return touchedFields.has(fieldName);
  };
  
  const reset = () => {
    touchedFields.clear();
  };
  
  const validate = (
    fieldName: string,
    value: string,
    rules: ValidationRule
  ): RealTimeValidationResult => {
    const touched = isTouched(fieldName);
    
    if (!touched) {
      return {
        isValid: true,
        touched: false,
      };
    }
    
    const result = validateField(value, rules);
    
    return {
      ...result,
      touched: true,
    };
  };
  
  return {
    touch,
    isTouched,
    reset,
    validate,
  };
};
