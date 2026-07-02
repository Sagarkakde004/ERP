import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { staffApi } from "../api/staffApi";
import toast from "react-hot-toast";

export const useStaff = (params = {}) =>
  useQuery({
    queryKey: ["staff", params],
    queryFn: () => staffApi.getAll(params),
  });

export const useActiveStaff = () =>
  useQuery({
    queryKey: ["staff-active"],
    queryFn: staffApi.getActive,
    staleTime: 60_000,
  });

export const useStaffStats = () =>
  useQuery({ queryKey: ["staff-stats"], queryFn: staffApi.getStats });

export const useCreateStaff = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: staffApi.create,
    onSuccess: () => {
      toast.success("Staff member added");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
};

export const useUpdateStaff = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => staffApi.update(id, data),
    onSuccess: () => {
      toast.success("Staff updated");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
};

export const useDeleteStaff = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: staffApi.delete,
    onSuccess: () => {
      toast.success("Staff set to inactive");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
  });
};
