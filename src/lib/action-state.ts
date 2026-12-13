export interface AuthState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: { full_name?: string; email?: string };
}

export interface ActionState {
  ok?: boolean;
  error?: string;
  message?: string;
  errors?: string[];
}
