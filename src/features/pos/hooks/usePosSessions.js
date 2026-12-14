import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/posSessionService.js";

const invalidateSessions = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.posSessions.all });
  qc.invalidateQueries({ queryKey: queryKeys.posRegisters.all });
  if (id) {
    qc.invalidateQueries({ queryKey: queryKeys.posSessions.detail(id) });
    qc.invalidateQueries({ queryKey: queryKeys.posSessions.summary(id) });
  }
};

export const usePosSessions = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.posSessions.list(params),
    queryFn: () => service.getPosSessions(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useOpenPosSessions = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.posSessions.open(params),
    queryFn: () => service.getOpenPosSessions(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const usePosSessionStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.posSessions.stats(params),
    queryFn: () => service.getPosSessionStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useActiveRegisterSession = (registerId, options = {}) =>
  useQuery({
    queryKey: queryKeys.posSessions.activeByRegister(registerId),
    queryFn: () => service.getActiveSessionForRegister(registerId),
    enabled: Boolean(registerId) && options.enabled !== false,
    retry: false,
    ...options,
  });

export const usePosSessionSummary = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.posSessions.summary(id),
    queryFn: () => service.getPosSessionSummary(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useOpenPosSession = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.openPosSession(data),
    onSuccess: () => invalidateSessions(qc),
  });
};

export const useClosePosSession = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.closePosSession(id, data),
    onSuccess: (_, variables) => invalidateSessions(qc, variables.id),
  });
};

export const useCancelPosSession = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.cancelPosSession(id, data),
    onSuccess: (_, variables) => invalidateSessions(qc, variables.id),
  });
};
