"use client";

import { useEffect, useState } from "react";
import { frontend_api } from "..";
import { Session } from "@ory/kratos-client";

const Sessions = () => {
  const [sessions, setSessions] = useState<Session[]>([]);

  useEffect(() => {
    frontend_api
      .listMySessions({}, { withCredentials: true })
      .then((response) => {
        setSessions(response.data);
      })
      .catch(() => {
        // Error loading sessions
      });
  }, []);

  return (
    <pre className="whitespace-pre-wrap">
      {JSON.stringify(sessions, null, 2)}
    </pre>
  );
};

export default Sessions;
