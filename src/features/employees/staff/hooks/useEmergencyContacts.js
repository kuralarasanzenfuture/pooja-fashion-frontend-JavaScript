import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as service from "../services/emergencyContactService.js";

export const useEmployeeEmergencyContacts = (employeeId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeEmergencyContacts.byEmployee(employeeId),
    queryFn: () => service.getEmergencyContactsByEmployee(employeeId),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useCreateEmergencyContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createEmergencyContact(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeEmergencyContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useUpdateEmergencyContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateEmergencyContact(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeEmergencyContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useSetPrimaryEmergencyContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.setPrimaryEmergencyContact(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeEmergencyContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useDeleteEmergencyContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteEmergencyContact(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeEmergencyContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};
