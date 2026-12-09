// custom: shows the file Windows handed to the program, at start or later
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DarkwriteAPIClient } from "@/api/api-client";
import { EXTERNAL_FILE_ROUTE, onExternalFile, useExternalFile } from "./store";

export function ExternalFileListener() {
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const pending = await DarkwriteAPIClient.externalFile.takePending();
      if (pending.isErr() || !pending.value) return;
      useExternalFile.getState().setFile(pending.value);
      navigate(EXTERNAL_FILE_ROUTE);
    };
    load();
    return onExternalFile(load);
  }, [navigate]);

  return null;
}
