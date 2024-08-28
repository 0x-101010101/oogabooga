import { useEffect } from "react";
import Toast from "@/components/toast/toast";
import { useToast } from "@/components/ui/use-toast";
import { DEFAULT_ERROR_MESSAGE } from "@/lib/constants";
import { DefaultError } from "@tanstack/query-core";
import { ErrorType } from "@/lib/types";
import { logger } from "@/lib/pino";

type UseToastProps = {
  type: ErrorType;
  errors?: DefaultError[] | null;
};

export const useToastMessages = ({ type, errors }: UseToastProps) => {
  const { toast } = useToast();

  useEffect(() => {
    if (type === "apiError" && errors?.length) {
      errors.forEach((error) => {
        logger.error({ error });
        toast({
          variant: "destructive",
          description: Toast({
            text: DEFAULT_ERROR_MESSAGE,
            type: "apiError",
          }),
        });
      });
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, errors]);
};
