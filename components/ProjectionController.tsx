"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  closeProjection,
  listenForProjection,
  useProjectionSession,
  restoreProjectionSession,
} from "@/lib/projection-session";
import dynamic from "next/dynamic";
const ProjectionControllerPanel = dynamic(
  () => import("./ProjectionControllerPanel").then((m) => m.ProjectionControllerPanel),
  { ssr: false },
);
export function ProjectionController() {
  const session = useProjectionSession();
  const params = useSearchParams();
  const pathname = usePathname();
  const visible = !!session && params.get("projection") !== "1";
  useEffect(() => {
    const stop = listenForProjection();
    restoreProjectionSession();
    return stop;
  }, []);
  useEffect(() => {
    if (pathname === "/login") closeProjection();
  }, [pathname]);
  useEffect(() => {
    document.body.classList.toggle("has-projection-controller", visible);
    return () => document.body.classList.remove("has-projection-controller");
  }, [visible]);
  if (!session || params.get("projection") === "1") return null;
  return <ProjectionControllerPanel session={session} />;
}
