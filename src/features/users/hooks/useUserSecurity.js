import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import {
  getUserSessions,
  revokeUserSession,
  revokeAllUserSessions,
  getUserLoginHistory,
  getPasswordHistory,
  toggleForcePasswordChange,
} from "../services/userService.js";

export const useUserSessions = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.userSecurity.sessions(params),
    queryFn: () => getUserSessions(params),
    placeholderData: (prev) => prev,
    ...options,
  });

export const useRevokeUserSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId) => revokeUserSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSecurity.all });
    },
  });
};

export const useRevokeAllUserSessions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId) => revokeAllUserSessions(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSecurity.all });
    },
  });
};

export const useUserLoginHistory = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.userSecurity.loginHistory(params),
    queryFn: () => getUserLoginHistory(params),
    placeholderData: (prev) => prev,
    ...options,
  });

export const usePasswordHistory = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.userSecurity.passwordHistory(params),
    queryFn: () => getPasswordHistory(params),
    placeholderData: (prev) => prev,
    ...options,
  });

export const useToggleForcePasswordChange = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, mustChangePassword }) =>
      toggleForcePasswordChange(userId, mustChangePassword),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSecurity.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      if (variables?.userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(variables.userId) });
      }
    },
  });
};
