import type { Metadata } from "next";
import { AnnouncementWorkspace } from "@/features/learning/components/announcement-workspace";

export const metadata: Metadata = { title: "Pengumuman · Siswa" };
export default function StudentAnnouncementsPage() { return <AnnouncementWorkspace mode="student" />; }
