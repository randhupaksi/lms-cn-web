export const learningSteps = [
  {
    id: "materials",
    number: "01",
    title: "Materi",
    description: "Buka materi dari course yang dapat Anda akses.",
  },
  {
    id: "assignments",
    number: "02",
    title: "Tugas",
    description: "Periksa instruksi, tenggat, dan status pengumpulan.",
  },
  {
    id: "assessments",
    number: "03",
    title: "Evaluasi",
    description: "Ikuti ujian atau kelola evaluasi sesuai peran Anda.",
  },
] as const;

export const roleGroups = [
  {
    id: "belajar",
    number: "01",
    title: "Belajar",
    description: "Akses materi, tugas, dan ujian melalui ruang belajar.",
    roles: ["Siswa"],
  },
  {
    id: "mengajar",
    number: "02",
    title: "Mengajar",
    description: "Siapkan materi dan kegiatan evaluasi sesuai akses guru.",
    roles: ["Guru"],
  },
  {
    id: "mengelola",
    number: "03",
    title: "Mengelola sekolah",
    description: "Kelola kegiatan sekolah sesuai hak akses masing-masing.",
    roles: ["Admin", "Kurikulum", "Kepala sekolah", "Superadmin"],
  },
] as const;

export const landingNavigation = [
  { id: "beranda", href: "/", label: "Beranda" },
  { id: "tentang", href: "/about", label: "Tentang LMS" },
  { id: "alur", href: "/learning-path", label: "Alur belajar" },
  { id: "peran", href: "/school-roles", label: "Akses peran" },
  { id: "bantuan", href: "/help", label: "Bantuan" },
] as const;

export const roleProfiles = [
  {
    id: "student",
    number: "01",
    role: "Siswa",
    area: "Ruang belajar",
    description:
      "Buka course yang diikuti, pelajari materi, kirim tugas, dan ikuti evaluasi yang tersedia.",
  },
  {
    id: "teacher",
    number: "02",
    role: "Guru",
    area: "Pengelolaan course",
    description:
      "Kelola materi dan evaluasi pada course yang ditugaskan, lalu tinjau tugas dan hasil siswa.",
  },
  {
    id: "curriculum",
    number: "03",
    role: "Kurikulum",
    area: "Koordinasi akademik",
    description:
      "Koordinasikan kegiatan akademik sekolah dan mengajar pada course yang ditugaskan secara khusus.",
  },
  {
    id: "admin",
    number: "04",
    role: "Admin",
    area: "Akun dan akses",
    description:
      "Kelola akun sekolah, status akses, dan kata sandi sementara sesuai kewenangan.",
  },
  {
    id: "principal",
    number: "05",
    role: "Kepala sekolah",
    area: "Pemantauan sekolah",
    description:
      "Tinjau kesiapan ujian, laporan, dan tindak lanjut tata kelola sekolah yang tersedia.",
  },
  {
    id: "superadmin",
    number: "06",
    role: "Superadmin",
    area: "Tata kelola sistem",
    description:
      "Akses fungsi tata kelola dan kewenangan administrator tingkat sekolah.",
  },
] as const;

export const landingFaqItems = [
  {
    question: "Identitas apa yang digunakan untuk masuk?",
    answer:
      "Gunakan NIS, NIP, atau username yang terdaftar beserta kata sandi dari sekolah. Jika identitas atau kata sandi tidak cocok, minta administrator sekolah memeriksa akses akun Anda.",
  },
  {
    question: "Kenapa course atau materi saya tidak terlihat?",
    answer:
      "Course dan materi mengikuti penugasan serta enrollment akun. Siswa melihat course yang diikutinya, sedangkan guru mengelola course yang ditugaskan. Hubungi administrator atau guru terkait jika aksesnya belum sesuai.",
  },
  {
    question: "Bagaimana cara mengumpulkan tugas?",
    answer:
      "Buka tugas pada course terkait, baca instruksinya, lalu kirim jawaban melalui format yang disediakan di tugas tersebut. Status pengumpulan dan feedback guru dapat ditinjau kembali di ruang tugas.",
  },
  {
    question: "Kapan hasil evaluasi bisa saya lihat?",
    answer:
      "Hasil siswa baru terlihat setelah guru yang bertugas memublikasikannya. Sebelum itu, hasil belum ditampilkan kepada siswa.",
  },
] as const;
