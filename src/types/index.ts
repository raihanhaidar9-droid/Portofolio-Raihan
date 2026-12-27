export type Status = 'in_progress' | 'completed' | 'archived'
export interface Profile { id: string; full_name: string; headline: string; tagline: string; bio: string; status_text: string; email: string; instagram: string; github_url: string; linkedin_url: string; avatar_url: string | null; strengths: string[] }
export interface Settings { id: number; site_title: string; default_theme: 'dark' | 'light' }
export interface Category { id: string; name: string; sort_order: number }
export interface Folder { id: string; parent_folder_id: string | null; name: string; created_at: string }
export interface Project { id: string; title: string; description: string; category: string | null; project_year: number | null; project_date: string | null; status: Status; is_draft: boolean; technologies: string[]; tags: string[]; thumbnail_url: string | null; cover_url: string | null; preview_url: string | null; github_url: string | null; live_url: string | null; folder_id: string | null; created_at: string; updated_at: string }
export interface FileRow { id: string; project_id: string | null; folder_id: string | null; file_name: string; file_type: string; mime_type: string; file_size: number; storage_path: string; uploaded_at: string; is_public: boolean; is_showcase: boolean; showcase_order: number | null }
export interface ShowcaseItem { id: string; project_id: string | null; file_id: string | null; folder_id: string | null; title: string | null; description: string | null; sort_order: number; is_featured: boolean; is_hero: boolean }
export interface Skill { id: string; name: string; description: string; icon: string; kind: 'technical' | 'personal'; level: 'unspecified' | 'learning' | 'practicing' | 'applied'; sort_order: number }
export interface Experience { id: string; title: string; organization: string; description: string; type: 'project' | 'organization' | 'work'; period: string; sort_order: number }
export interface Education { id: string; institution: string; program: string; description: string; period: string; sort_order: number }
export interface SiteData { profile: Profile | null; settings: Settings | null; categories: Category[]; folders: Folder[]; projects: Project[]; files: FileRow[]; showcase: ShowcaseItem[]; skills: Skill[]; experiences: Experience[]; education: Education[] }
