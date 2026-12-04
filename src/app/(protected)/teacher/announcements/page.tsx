import type { Metadata } from "next";
import { AnnouncementWorkspace } from "@/features/learning/components/announcement-workspace";

export const metadata: Metadata = { title: "Pengumuman · Guru" };
export default function TeacherAnnouncementsPage() { return <AnnouncementWorkspace mode="teacher" />; }
