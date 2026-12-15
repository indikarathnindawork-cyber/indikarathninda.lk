import React, { useEffect, useMemo, useRef } from "react";
import sourceHtml from "../assets/StudentFinderOS.html?raw";
import bridgeScript from "../assets/student-finder-os-bridge.js?raw";

type Course = {
  id: string | number;
  title?: string;
  sub?: string;
  description?: string;
  duration?: string;
  topics?: string[] | string | null;
  isLocked?: boolean;
  resource_type?: string | null;
  resource_url?: string | null;
  pdf_url?: string | null;
  video_id?: string | null;
  year?: number | string | null;
  term?: number | string | null;
  [key: string]: unknown;
};

type Props = {
  courses: Course[];
  currentUser: any;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onLogout: () => void;
};

export default function StudentFinderOS({ courses, currentUser, isAdmin, onOpenAdmin, onLogout }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const payload = useMemo(() => ({
    type: "STUDENT_FINDER_DATA",
    courses,
    user: {
      email: currentUser?.email || "",
      full_name: currentUser?.user_metadata?.full_name || "",
      exam_year: currentUser?.user_metadata?.exam_year || "",
      whatsapp_number: currentUser?.user_metadata?.whatsapp_number || ""
    },
    isAdmin,
    mode: "student"
  }), [courses, currentUser, isAdmin]);

  const srcDoc = useMemo(
    () => sourceHtml.replace("</body>", "<script>" + bridgeScript + "</script></body>"),
    []
  );

  const sendData = () => frameRef.current?.contentWindow?.postMessage(payload, "*");

  useEffect(() => {
    sendData();
  }, [payload]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === "STUDENT_FINDER_LOGOUT") onLogout();
      if (event.data?.type === "STUDENT_FINDER_OPEN_ADMIN") onOpenAdmin();
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onLogout, onOpenAdmin]);

  return (
    <iframe
      ref={frameRef}
      title="Student Finder OS"
      srcDoc={srcDoc}
      onLoad={sendData}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      className="block h-[100dvh] w-full border-0 bg-[#F5F5F7]"
    />
  );
}
