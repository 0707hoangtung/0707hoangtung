import React from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  GraduationCap, 
  Award, 
  Edit3, 
  Calendar,
  Camera
} from 'lucide-react';
import { TeacherProfile } from '../types';

interface TeacherHeroProps {
  profile: TeacherProfile;
  isAdmin: boolean;
  onOpenProfileModal: () => void;
  // Optional for backward compatibility
  documents?: any[];
  onQuickFilter?: (filterType: 'giao-an' | 'ho-so' | 'de-thi' | 'tltk') => void;
}

export const TeacherHero: React.FC<TeacherHeroProps> = ({
  profile,
  isAdmin,
  onOpenProfileModal,
}) => {
  return (
    <div className="bg-gradient-to-br from-[#1d62ed] via-[#2267f3] to-[#154dbf] text-white rounded-2xl p-6 sm:p-7 shadow-lg shadow-blue-900/15 mb-8 border border-blue-400/40 relative overflow-hidden">
      
      {/* Background Decorative Pattern */}
      <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />
      <div className="absolute right-1/3 -bottom-20 w-64 h-64 rounded-full bg-blue-300/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        
        {/* Left: Teacher Profile Info & Avatar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 flex-1 min-w-0">
          
          {/* Avatar Container with quick edit trigger */}
          <div 
            onClick={isAdmin ? onOpenProfileModal : undefined}
            className={`relative group shrink-0 ${isAdmin ? 'cursor-pointer' : ''}`}
            title={isAdmin ? 'Nhấp để đổi ảnh đại diện hoặc chỉnh sửa hồ sơ' : profile.name}
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-tr from-white to-blue-200 p-0.5 shadow-lg shadow-blue-950/30 group-hover:scale-105 transition-transform duration-200">
              <div className="w-full h-full bg-blue-800/80 rounded-2xl flex items-center justify-center overflow-hidden relative">
                {profile.avatarUrl ? (
                  <img 
                    src={profile.avatarUrl} 
                    alt={profile.name} 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-10 h-10 sm:w-12 sm:h-12 text-blue-200" />
                )}

                {/* Hover overlay for admin */}
                {isAdmin && (
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera className="w-6 h-6 text-white drop-shadow" />
                  </div>
                )}
              </div>
            </div>

            {isAdmin && (
              <button
                id="edit-profile-avatar-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProfileModal();
                }}
                className="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-white hover:bg-blue-50 text-[#1d62ed] shadow-md text-xs transition-transform active:scale-95 cursor-pointer"
                title="Thay đổi ảnh đại diện / tiểu sử"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Teacher Details */}
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {profile.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/30">
                {profile.title}
              </span>
              {profile.homeroomClass && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-400/30 text-white border border-blue-300/40">
                  GVCN Lớp {profile.homeroomClass}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs sm:text-sm text-blue-100">
              <div className="flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-blue-200" />
                <span>{profile.subject}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-300" />
                <span>{profile.school}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-200" />
                <span>Năm học {profile.academicYear}</span>
              </div>
            </div>

            {profile.bio && (
              <p className="text-xs sm:text-sm text-blue-100/90 italic max-w-2xl line-clamp-2 pt-0.5">
                &ldquo;{profile.bio}&rdquo;
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-blue-200">
              {profile.email && (
                <a href={`mailto:${profile.email}`} className="flex items-center gap-1 hover:text-white transition-colors">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{profile.email}</span>
                </a>
              )}
              {profile.phone && (
                <a href={`tel:${profile.phone}`} className="flex items-center gap-1 hover:text-white transition-colors">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{profile.phone}</span>
                </a>
              )}
            </div>
          </div>

        </div>

        {/* Right action button if Admin */}
        {isAdmin && (
          <button
            id="hero-edit-profile-btn"
            onClick={onOpenProfileModal}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-xs font-semibold text-white transition-all cursor-pointer shadow-sm"
          >
            <Edit3 className="w-4 h-4" />
            <span>Chỉnh sửa hồ sơ</span>
          </button>
        )}

      </div>

    </div>
  );
};

