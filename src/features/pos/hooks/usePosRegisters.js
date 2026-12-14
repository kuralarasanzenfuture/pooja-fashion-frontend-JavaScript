import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/posRegisterService.js";

const invalidateRegisters = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.posRegisters.all });
  qc.invalidateQueries({ queryKey: queryKeys.posSessions.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.posRegisters.detail(id) });
};

export const usePosRegisters = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.posRegisters.list(params),
    queryFn: () => service.getPosRegisters(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllPosRegisters = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.posRegisters.allList(params),
    queryFn: () => service.getAllPosRegisters(params),
    staleTime: 1000 * 60 * 3,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePosRegisterStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.posRegisters.stats(params),
    queryFn: () => service.getPosRegisterStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const usePosRegister = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.posRegisters.detail(id),
    queryFn: () => service.getPosRegisterById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreatePosRegister = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createPosRegister(data),
    onSuccess: () => invalidateRegisters(qc),
  });
};

export const useUpdatePosRegister = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updatePosRegister(id, data),
    onSuccess: (_, variables) => invalidateRegisters(qc, variables.id),
  });
};

export const useUpdatePosRegisterStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => service.updatePosRegisterStatus(id, is_active),
    onSuccess: (_, variables) => invalidateRegisters(qc, variables.id),
  });
};

export const useSetDefaultPosRegister = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.setDefaultPosRegister(id),
    onSuccess: (_, id) => invalidateRegisters(qc, id),
  });
};

export const useDeletePosRegister = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deletePosRegister(id),
    onSuccess: () => invalidateRegisters(qc),
  });
};
