import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import { useToast } from '../../context/ToastContext';
import {
  getTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  uploadImageFile,
  getCachedTeamMembers,
  subscribeToTeamMembers,
  provisionAdminAccount,
  getCachedUsers,
  getUsers,
  updateUser
} from '../../firebase/services';
import { TeamMember, CompanyScopeId, AdminUser } from '../../types';
import { db } from '../../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import { Input, TextArea, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Search,
  CheckCircle2,
  Sparkles,
  Shield,
  Building,
  Layers,
  Palette,
  KeyRound,
  Copy,
  Eye,
  EyeOff,
  Mail,
  Phone
} from 'lucide-react';

interface ColorTheme {
  id: string;
  name: string;
  colorLabel: string;
  circleBorder: string;
  circleShadow: string;
  circleHoverShadow: string;
  badgeBg: string;
  sampleHex: string;
}

const COLOR_THEMES: ColorTheme[] = [
  {
    id: 'amber',
    name: 'Amber Gold',
    colorLabel: 'Executive & Leadership',
    circleBorder: 'border-amber-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(245,158,11,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(245,158,11,0.7)]',
    badgeBg: 'bg-amber-500',
    sampleHex: '#f59e0b',
  },
  {
    id: 'blue',
    name: 'Royal Blue',
    colorLabel: 'Corporate & CCTV',
    circleBorder: 'border-blue-500',
    circleShadow: 'shadow-[0_10px_30px_rgba(59,130,246,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(59,130,246,0.7)]',
    badgeBg: 'bg-blue-600',
    sampleHex: '#2563eb',
  },
  {
    id: 'cyan',
    name: 'Cyan Neon',
    colorLabel: 'Fiber Optics & Broadband',
    circleBorder: 'border-cyan-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(6,182,212,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(6,182,212,0.7)]',
    badgeBg: 'bg-cyan-600',
    sampleHex: '#0891b2',
  },
  {
    id: 'teal',
    name: 'Teal Fresh',
    colorLabel: 'Logistics & Depot Operations',
    circleBorder: 'border-teal-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(20,184,166,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(20,184,166,0.7)]',
    badgeBg: 'bg-teal-600',
    sampleHex: '#0d9488',
  },
  {
    id: 'indigo',
    name: 'Indigo Enterprise',
    colorLabel: 'Enterprise Networking & ITTI',
    circleBorder: 'border-indigo-500',
    circleShadow: 'shadow-[0_10px_30px_rgba(99,102,241,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(99,102,241,0.7)]',
    badgeBg: 'bg-indigo-600',
    sampleHex: '#4f46e5',
  },
  {
    id: 'emerald',
    name: 'Emerald Pure',
    colorLabel: 'Chiplun Water & Quality',
    circleBorder: 'border-emerald-500',
    circleShadow: 'shadow-[0_10px_30px_rgba(16,185,129,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(16,185,129,0.7)]',
    badgeBg: 'bg-emerald-600',
    sampleHex: '#059669',
  },
  {
    id: 'sky',
    name: 'Sky Cool',
    colorLabel: 'Cold-Chain & Dairy Fleet',
    circleBorder: 'border-sky-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(56,189,248,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(56,189,248,0.7)]',
    badgeBg: 'bg-sky-500',
    sampleHex: '#0284c7',
  },
  {
    id: 'rose',
    name: 'Rose Vibrant',
    colorLabel: 'Customer Desk & Hospitality',
    circleBorder: 'border-rose-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(244,63,94,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(244,63,94,0.7)]',
    badgeBg: 'bg-rose-500',
    sampleHex: '#e11d48',
  },
  {
    id: 'purple',
    name: 'Purple Modern',
    colorLabel: 'Digital Infrastructure',
    circleBorder: 'border-purple-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(168,85,247,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(168,85,247,0.7)]',
    badgeBg: 'bg-purple-600',
    sampleHex: '#9333ea',
  },
];

export const AdminTeamPage: React.FC = () => {
  const { success, error } = useToast();
  const { isSuperAdmin, isInnovationsAdmin, isAmAdmin } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const [searchParams] = useSearchParams();
  const consoleParam = searchParams.get('console');

  const effectiveConsole = (isAmAdmin || consoleParam === 'am-distributors' || outletCtx?.activeConsole === 'am-distributors')
    ? 'am-distributors'
    : (isInnovationsAdmin || consoleParam === 'nexalus-innovations' || outletCtx?.activeConsole === 'nexalus-innovations')
    ? 'nexalus-innovations'
    : 'master';

  const [members, setMembers] = useState<TeamMember[]>(() => getCachedTeamMembers('all'));
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const getInitialFilterDivision = (): 'all' | 'corporate' | 'nexalus-innovations' | 'am-distributors' => {
    if (effectiveConsole === 'am-distributors') return 'am-distributors';
    if (effectiveConsole === 'nexalus-innovations') return 'nexalus-innovations';
    return 'corporate';
  };

  const [filterDivision, setFilterDivision] = useState<'all' | 'corporate' | 'nexalus-innovations' | 'am-distributors'>(getInitialFilterDivision);

  useEffect(() => {
    if (effectiveConsole === 'am-distributors') {
      setFilterDivision('am-distributors');
    } else if (effectiveConsole === 'nexalus-innovations') {
      setFilterDivision('nexalus-innovations');
    } else {
      setFilterDivision('corporate');
    }
  }, [effectiveConsole]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [inspectMember, setInspectMember] = useState<TeamMember | null>(null);
  const [showInspectPass, setShowInspectPass] = useState(false);
  const [usersList, setUsersList] = useState<AdminUser[]>(() => getCachedUsers());
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<TeamMember | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [deptType, setDeptType] = useState<'leadership' | 'tech' | 'logistics' | 'operations'>('leadership');
  const [division, setDivision] = useState<'all' | 'corporate' | 'nexalus-innovations' | 'am-distributors'>('all');
  const [image, setImage] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [tag, setTag] = useState('');
  const [selectedThemeId, setSelectedThemeId] = useState('amber');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Optional Portal Login Account (Sales Person / Delivery Boy)
  const [createLoginAccount, setCreateLoginAccount] = useState(false);
  const [portalRole, setPortalRole] = useState<'sales_person' | 'delivery_boy'>('sales_person');
  const [portalEmail, setPortalEmail] = useState('');
  const [portalPassword, setPortalPassword] = useState('');
  const [portalPhone, setPortalPhone] = useState('');
  const [createdPortalCreds, setCreatedPortalCreds] = useState<{
    name: string;
    email: string;
    password: string;
    roleLabel: string;
  } | null>(null);

  const lockedDivision =
    effectiveConsole === 'am-distributors'
      ? 'am-distributors'
      : effectiveConsole === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : null;

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await getTeamMembers('all');
      setMembers(data);
      if (db) {
        getDocs(collection(db, 'users'))
          .then(snap => {
            const list = snap.docs.map(d => ({ uid: d.id, ...d.data() } as AdminUser));
            if (list.length > 0) setUsersList(list);
          })
          .catch(() => {});
      }
    } catch (err: any) {
      error('Error', 'Failed to load team members: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToTeamMembers((fresh) => {
      if (fresh && fresh.length > 0) {
        setMembers(fresh);
      }
    }, 'all');
    return () => unsub();
  }, []);

  const openCreateModal = () => {
    setEditingMember(null);
    setName('');
    setRole('');
    setCreateLoginAccount(false);
    setPortalRole('sales_person');
    setPortalEmail('');
    setPortalPassword('');
    setPortalPhone('');
    if (lockedDivision === 'am-distributors') {
      setDepartment('Distribution & Cold-Chain Logistics');
      setDeptType('logistics');
      setDivision('am-distributors');
      setSelectedThemeId('teal');
    } else if (lockedDivision === 'nexalus-innovations') {
      setDepartment('Optical Fiber & CCTV Engineering');
      setDeptType('tech');
      setDivision('nexalus-innovations');
      setSelectedThemeId('blue');
    } else {
      setDepartment('Leadership & Strategic Direction');
      setDeptType('leadership');
      setDivision('corporate');
      setSelectedThemeId('amber');
    }
    setImage('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80');
    setSpecialty('Leading operations, strategic execution, and regional customer success.');
    setTag('MANAGEMENT');
    setIsModalOpen(true);
  };

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member);
    setName(member.name);
    setRole(member.role);
    setDepartment(member.department);
    setDeptType(member.deptType || 'leadership');
    setDivision(lockedDivision || member.division || 'corporate');
    setImage(member.image);
    setSpecialty(member.specialty);
    setTag(member.tag);

    // Find closest matching color theme
    const matched = COLOR_THEMES.find(t => t.circleBorder === member.circleBorder) || COLOR_THEMES[0];
    setSelectedThemeId(matched.id);
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      try {
        const url = await uploadImageFile(e.target.files[0], 'team');
        setImage(url);
        success('Image Uploaded', 'Team member photo attached successfully.');
      } catch (err: any) {
        error('Upload Failed', err.message);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !role.trim()) {
      error('Validation Error', 'Full Name and Designation / Role are required.');
      return;
    }

    if (!editingMember && createLoginAccount) {
      if (!portalEmail.trim() || !portalEmail.includes('@')) {
        error('Validation Error', 'Valid Login Email is required for Sales Person / Delivery Boy account.');
        return;
      }
      if (portalPassword.trim().length < 6) {
        error('Validation Error', 'Login Password must be at least 6 characters.');
        return;
      }
      if (portalPhone.trim() && !/^\d{10}$/.test(portalPhone.trim())) {
        error('Validation Error', 'Mobile / Phone number must be exactly 10 digits.');
        return;
      }
    }

    if (isAmAdmin && division !== 'am-distributors') {
      error('Access Denied', 'A.M. Distributors administrators can only add or update personnel for A.M. Distributors Chiplun.');
      return;
    }
    if (isInnovationsAdmin && division === 'am-distributors') {
      error('Access Denied', 'Nexalus Innovations administrators cannot manage personnel for A.M. Distributors.');
      return;
    }

    const theme = COLOR_THEMES.find(t => t.id === selectedThemeId) || COLOR_THEMES[0];
    const effectiveDivision = lockedDivision || division;

    const payload = {
      name: name.trim(),
      role: role.trim(),
      department: department.trim() || 'General Operations',
      deptType,
      division: effectiveDivision,
      image: image.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
      specialty: specialty.trim() || 'Dedicated team member driving excellence.',
      tag: tag.trim() || role.split(' ')[0].toUpperCase(),
      circleBorder: theme.circleBorder,
      circleShadow: theme.circleShadow,
      circleHoverShadow: theme.circleHoverShadow,
      badgeBg: theme.badgeBg,
      published: true,
    };

    setIsSaving(true);
    try {
      if (editingMember) {
        await updateTeamMember(editingMember.id, payload);
        let syncedPortalRole: string | null = null;
        if (payload.role === 'Sales Person' || payload.role === 'Delivery Boy') {
          const nextPortalRole = payload.role === 'Delivery Boy' ? 'delivery_boy' : 'sales_person';
          const oldName = editingMember.name.trim().toLowerCase();
          const newName = payload.name.trim().toLowerCase();
          const targetEntity = effectiveDivision === 'am-distributors' ? 'am-distributors' : 'nexalus-innovations';
          const liveUsers = usersList.length > 0 ? usersList : await getUsers();
          const matchedUser = liveUsers.find(
            u =>
              u.role !== 'customer' &&
              u.role !== 'super_admin' &&
              ((editingMember.portalUid && u.uid === editingMember.portalUid) ||
                (editingMember.loginEmail && u.email?.trim().toLowerCase() === editingMember.loginEmail.trim().toLowerCase()) ||
                u.displayName?.trim().toLowerCase() === oldName ||
                u.displayName?.trim().toLowerCase() === newName)
          );
          if (matchedUser) {
            const updatedUser = await updateUser(matchedUser.uid, {
              role: nextPortalRole,
              displayName: payload.name,
              assignedBrandId: targetEntity
            });
            if (updatedUser) {
              setUsersList(prev => prev.map(u => (u.uid === updatedUser.uid ? updatedUser : u)));
              syncedPortalRole = payload.role;
            }
          }
        }
        success(
          'Member Updated',
          syncedPortalRole
            ? `${payload.name} updated & portal login role synced to ${syncedPortalRole}.`
            : `${payload.name} details have been updated successfully.`
        );
      } else {
        const currentCompanyScope: CompanyScopeId = effectiveConsole === 'am-distributors'
          ? 'am-distributors'
          : (effectiveConsole === 'nexalus-innovations' ? 'nexalus-innovations' : 'nexalus-llp');

        let createdUid: string | undefined;
        if (createLoginAccount) {
          const targetEntity =
            effectiveDivision === 'am-distributors' ? 'am-distributors' : 'nexalus-innovations';
          const provRes = await provisionAdminAccount({
            displayName: payload.name,
            email: portalEmail.trim().toLowerCase(),
            password: portalPassword.trim(),
            role: portalRole,
            assignedBrandId: targetEntity,
            companyScope: targetEntity,
            active: true,
            sendResetEmail: false,
            phone: portalPhone.trim() || undefined
          });
          createdUid = provRes?.user?.uid;
          if (createdUid) {
            await updateUser(createdUid, { createdPassword: portalPassword.trim() } as any);
          }
          await createTeamMember(
            {
              ...payload,
              companyId: currentCompanyScope,
              loginEmail: portalEmail.trim().toLowerCase(),
              loginPassword: portalPassword.trim(),
              ...(portalPhone.trim() ? { phone: portalPhone.trim() } : {}),
              ...(createdUid ? { portalUid: createdUid } : {})
            },
            currentCompanyScope
          );
          setCreatedPortalCreds({
            name: payload.name,
            email: portalEmail.trim().toLowerCase(),
            password: portalPassword.trim(),
            roleLabel:
              portalRole === 'sales_person'
                ? `Sales Person (${targetEntity === 'am-distributors' ? 'A.M. Distributors' : 'Nexalus Innovations'})`
                : `Delivery Boy (${targetEntity === 'am-distributors' ? 'A.M. Distributors' : 'Nexalus Innovations'})`
          });
          success('Member & Login Created', `${payload.name} added to team & portal login created.`);
        } else {
          await createTeamMember({ ...payload, companyId: currentCompanyScope }, currentCompanyScope);
          success('Member Added', `${payload.name} has been added to Our Team.`);
        }
      }
      setIsModalOpen(false);
      setMembers(getCachedTeamMembers('all'));
      await loadData();
    } catch (err: any) {
      error('Save Failed', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;

    if (isAmAdmin && deleteCandidate.division !== 'am-distributors') {
      error('Access Denied', 'You cannot delete team members outside A.M. Distributors Chiplun.');
      return;
    }
    if (isInnovationsAdmin && deleteCandidate.division === 'am-distributors') {
      error('Access Denied', 'You cannot delete A.M. Distributors team members.');
      return;
    }

    setIsDeleting(true);
    try {
      await deleteTeamMember(deleteCandidate.id);
      success('Member Removed', `${deleteCandidate.name} has been removed from Our Team.`);
      setDeleteCandidate(null);
      setMembers(getCachedTeamMembers('all'));
      await loadData();
    } catch (err: any) {
      error('Delete Failed', err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const currentTheme = COLOR_THEMES.find(t => t.id === selectedThemeId) || COLOR_THEMES[0];

  // Filtering with strict role boundaries
  const filteredMembers = members.filter(m => {
    let matchesDivision = false;
    const isAmWorkspace = (effectiveConsole as string) === 'am-distributors' || isAmAdmin;
    if (isAmWorkspace) {
      matchesDivision = m.companyId === 'am-distributors' || m.division === 'am-distributors' || m.id.startsWith('team-am-');
    } else if (effectiveConsole === 'nexalus-innovations' || isInnovationsAdmin) {
      matchesDivision = (m.companyId === 'nexalus-innovations' || m.division === 'nexalus-innovations' || m.id.startsWith('team-nex-')) &&
        m.division !== 'am-distributors' && m.companyId !== 'am-distributors';
    } else {
      matchesDivision = (m.companyId === 'nexalus-llp' || m.division === 'corporate' || m.id.startsWith('team-llp-')) &&
        m.division !== 'am-distributors' && m.companyId !== 'am-distributors';
    }

    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.specialty.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.tag.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesDivision && matchesSearch;
  });

  const divisionOptions = useMemo(() => {
    if (lockedDivision === 'am-distributors' || effectiveConsole === 'am-distributors' || isAmAdmin) {
      return [
        { value: 'am-distributors', label: 'A.M. Distributors (Chiplun FMCG Depot Only)' }
      ];
    }
    return [
      { value: 'corporate', label: 'Parent Corporate Leadership (Nexalus Innovations LLP)' },
      { value: 'nexalus-innovations', label: 'Technical & Engineering Division (Nexalus Innovations)' }
    ];
  }, [lockedDivision, effectiveConsole, isAmAdmin]);

  const parentMembers = members.filter(m => m.division === 'corporate' || m.division === 'all').length;
  const nexalusMembers = members.filter(m => m.division === 'nexalus-innovations').length;
  const parentTotal = parentMembers + nexalusMembers;
  const amMembers = members.filter(m => m.division === 'am-distributors').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-6 h-6" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {effectiveConsole === 'master'
                ? 'Corporate Leadership & Executive Team'
                : effectiveConsole === 'nexalus-innovations'
                ? 'Nexalus Innovations Tech & Engineering Team'
                : 'A.M. Distributors Chiplun Depot & Logistics Team'}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            {effectiveConsole === 'master'
              ? 'Manage executive partners, directors, and governance leadership for Nexalus Innovations LLP.'
              : effectiveConsole === 'nexalus-innovations'
              ? 'Manage CCTV engineers, optical fiber specialists, and enterprise network administrators.'
              : 'Manage refrigerated fleet captains, Chiplun depot managers, and dairy compliance staff.'}
          </p>
        </div>

        <Button
          variant="primary"
          onClick={openCreateModal}
          icon={<Plus className="w-4 h-4" />}
          className="bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 font-bold shrink-0 w-full sm:w-auto justify-center"
        >
          Add Team Member
        </Button>
      </div>

      {/* Summary KPI Badges (Scoped strictly by active workspace) */}
      {effectiveConsole === 'am-distributors' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 max-w-lg gap-4">
          <div className="bg-white p-5 rounded-2xl border border-teal-200 bg-teal-50/30 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
              Chiplun Depot Logistics Team
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-teal-700">{amMembers}</span>
              <span className="text-xs font-bold text-slate-400">depot staff</span>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Active Logistics Entity
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-base font-black text-slate-900">A.M. Distributors</span>
              <span className="text-xs font-bold text-teal-600">Chiplun</span>
            </div>
          </div>
        </div>
      ) : effectiveConsole === 'nexalus-innovations' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 max-w-lg gap-4">
          <div className="bg-white p-5 rounded-2xl border border-indigo-200 bg-indigo-50/30 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
              Nexalus Innovations Tech Team
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-indigo-700">{nexalusMembers}</span>
              <span className="text-xs font-bold text-slate-400">engineers &amp; staff</span>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Active Division
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-base font-black text-slate-900">Tech &amp; Security</span>
              <span className="text-xs font-bold text-indigo-600">Fiber &amp; CCTV</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
              Parent Corporate Leadership &amp; Team
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-blue-700">{parentMembers}</span>
              <span className="text-xs font-bold text-slate-400">members active</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Active Corporate Entity
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-base font-black text-slate-900">Nexalus Innovations LLP</span>
              <span className="text-xs font-bold text-blue-600">Corporate HQ</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Current Directory Scope
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-sm font-bold text-slate-800">
                {filterDivision === 'corporate' ? 'Parent Company Only' : filterDivision === 'all' ? 'Consolidated (All Units)' : filterDivision}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Division Filter Tabs - Strictly Parent Company Only in Parent Console */}
        {effectiveConsole === 'master' ? (
          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            <button
              onClick={() => setFilterDivision('all')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                filterDivision === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Parent Personnel ({parentTotal})
            </button>
            <button
              onClick={() => setFilterDivision('corporate')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                filterDivision === 'corporate'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Executive Leadership ({parentMembers})
            </button>
            <button
              onClick={() => setFilterDivision('nexalus-innovations')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                filterDivision === 'nexalus-innovations'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Engineering & Tech ({nexalusMembers})
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className={`text-xs font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border ${
              effectiveConsole === 'am-distributors'
                ? 'bg-teal-50 text-teal-800 border-teal-200'
                : 'bg-indigo-50 text-indigo-800 border-indigo-200'
            }`}>
              {effectiveConsole === 'am-distributors' ? 'A.M. Distributors Personnel' : 'Nexalus Innovations Personnel'}
            </span>
          </div>
        )}

        {/* Search */}
        <div className="w-full md:w-72 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search team member..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* Team Members Grid View */}
      {isLoading && members.length === 0 ? (
        <div className="py-20 text-center space-y-3 bg-white rounded-2xl border border-slate-200">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-500">Loading team members...</p>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="py-20 text-center space-y-4 bg-white rounded-2xl border border-slate-200">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">No team members found</h3>
            <p className="text-xs text-slate-500">Try adjusting your filters or add a new team member.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={openCreateModal}
            icon={<Plus className="w-4 h-4" />}
          >
            Add First Member
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredMembers.map(member => (
            <div
              key={member.id}
              onClick={() => {
                setShowInspectPass(false);
                setInspectMember(member);
              }}
              className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 p-6 flex flex-col justify-between group relative overflow-hidden cursor-pointer"
            >
              {/* Division Badge Pill */}
              <div className="flex items-center justify-between w-full mb-4">
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                    member.division === 'corporate'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : member.division === 'nexalus-innovations'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : member.division === 'am-distributors'
                      ? 'bg-teal-50 text-teal-700 border-teal-200'
                      : 'bg-purple-50 text-purple-700 border-purple-200'
                  }`}
                >
                  {member.division === 'corporate'
                    ? 'Parent (Nexalus LLP)'
                    : member.division === 'nexalus-innovations'
                    ? 'Nexalus Innovations'
                    : member.division === 'am-distributors'
                    ? 'A.M. Distributors'
                    : 'All Websites'}
                </span>

                {/* Edit & Delete Action Buttons */}
                <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => openEditModal(member)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit Member"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteCandidate(member)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete Member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Round Photo with Colored Border & Shadow */}
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-4">
                  <div
                    className={`w-32 h-32 rounded-full p-1 border-4 ${
                      member.circleBorder || 'border-blue-500'
                    } ${
                      member.circleShadow || 'shadow-[0_10px_30px_rgba(59,130,246,0.45)]'
                    } ${
                      member.circleHoverShadow || 'group-hover:shadow-[0_16px_40px_rgba(59,130,246,0.7)]'
                    } transition-all duration-300 overflow-hidden bg-slate-100 flex items-center justify-center`}
                  >
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  {member.tag && (
                    <span
                      className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white shadow-md whitespace-nowrap ${
                        member.badgeBg || 'bg-blue-600'
                      }`}
                    >
                      {member.tag}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                  {member.name}
                </h3>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-wide mt-1">
                  {member.role}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                  {member.department}
                </p>
              </div>

              {/* Specialty & Description */}
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {member.specialty}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Member Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingMember ? 'Edit Team Member' : 'Add New Team Member'}
        subtitle="Configure circular photo, matched color glow, role, and division visibility."
        maxWidth="2xl"
      >
        <form onSubmit={handleSave} className="space-y-5 p-6 overflow-y-auto max-h-[75vh]">
          {/* Live Preview Box */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative shrink-0">
              <div
                className={`w-28 h-28 rounded-full p-1 border-4 ${currentTheme.circleBorder} ${currentTheme.circleShadow} transition-all duration-300 overflow-hidden bg-slate-200 flex items-center justify-center`}
              >
                <img
                  src={image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80'}
                  alt="Preview"
                  className="w-full h-full object-cover rounded-full"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';
                  }}
                />
              </div>
              <span
                className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white shadow-md whitespace-nowrap ${currentTheme.badgeBg}`}
              >
                {tag || 'TAG'}
              </span>
            </div>

            <div className="text-center sm:text-left space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Live Card Preview
              </div>
              <h4 className="text-base font-black text-slate-900">
                {name || 'Team Member Name'}
              </h4>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wide">
                {role || 'Role / Designation'}
              </p>
              <p className="text-[11px] text-slate-500">
                {department || 'Department'}
              </p>
            </div>
          </div>

          {/* Color Theme Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Circle Color Theme &amp; Matching Glow Shadow
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {COLOR_THEMES.map(theme => {
                const isSelected = selectedThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedThemeId(theme.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/30'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="w-4 h-4 rounded-full border border-white shadow-xs shrink-0"
                        style={{ backgroundColor: theme.sampleHex }}
                      />
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 leading-tight">
                        {theme.name}
                      </p>
                      <p className="text-[9px] text-slate-500 truncate">
                        {theme.colorLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Member Name & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name *"
              placeholder="e.g. Rahul Patil"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Designation / Role *
              </label>
              <select
                value={
                  role === 'Sales Person'
                    ? 'Sales Person'
                    : role === 'Delivery Boy'
                    ? 'Delivery Boy'
                    : '__custom__'
                }
                onChange={e => {
                  const v = e.target.value;
                  if (v === 'Sales Person') {
                    setRole('Sales Person');
                    setPortalRole('sales_person');
                  } else if (v === 'Delivery Boy') {
                    setRole('Delivery Boy');
                    setPortalRole('delivery_boy');
                  } else {
                    if (role === 'Sales Person' || role === 'Delivery Boy') {
                      setRole('');
                    }
                  }
                }}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              >
                <option value="__custom__">Custom Role (Type below)...</option>
                <option value="Sales Person">Sales Person</option>
                <option value="Delivery Boy">Delivery Boy</option>
              </select>
              {role !== 'Sales Person' && role !== 'Delivery Boy' && (
                <Input
                  placeholder="Type custom role (e.g. Lead CCTV Engineer)"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  required
                />
              )}
            </div>
          </div>

          {/* Department & Dept Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Department Name"
              placeholder="e.g. Enterprise Fiber Division"
              value={department}
              onChange={e => setDepartment(e.target.value)}
            />
            <Select
              label="Department Category"
              value={deptType}
              onChange={e => setDeptType(e.target.value as any)}
              options={[
                { value: 'leadership', label: 'Leadership & Board' },
                { value: 'tech', label: 'Technical & Engineering' },
                { value: 'logistics', label: 'Logistics & Warehouse Depot' },
                { value: 'operations', label: 'Client Support & Operations' },
              ]}
            />
          </div>

          {/* Division (Website Target) & Badge Tag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Select
                label="Display on Website(s) *"
                value={lockedDivision || division}
                onChange={e => setDivision(e.target.value as any)}
                options={divisionOptions}
                disabled={Boolean(lockedDivision)}
              />
              {lockedDivision && (
                <span className="text-[11px] font-semibold text-emerald-700 block mt-1.5 flex items-center gap-1">
                  🔒 Locked to {lockedDivision === 'am-distributors' ? 'A.M. Distributors Chiplun' : 'Nexalus Innovations'} in this console.
                </span>
              )}
            </div>
            <Input
              label="Badge Tag Pill (Shown under circle)"
              placeholder="e.g. LEADERSHIP, SURVEILLANCE, FIBER TECH"
              value={tag}
              onChange={e => setTag(e.target.value.toUpperCase())}
            />
          </div>

          {/* Photo URL & Local Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Photo Source (URL or Upload Image)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://images.unsplash.com/... or uploaded file"
                value={image}
                onChange={e => setImage(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
              />
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-[11px] text-slate-500">
              Tip: Upload a square portrait photo for the best circular presentation.
            </p>
          </div>

          {/* Specialty / Description */}
          <TextArea
            label="Specialty / Core Focus (Bio)"
            rows={3}
            placeholder="e.g. Specializes in multi-gigabit campus switching, Fluke cable certifications, and server rack installations."
            value={specialty}
            onChange={e => setSpecialty(e.target.value)}
          />

          {/* Optional Portal Login Account for Sales Person / Delivery Boy */}
          {!editingMember && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createLoginAccount}
                  onChange={e => setCreateLoginAccount(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <div>
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                    <span>Create Portal Login Account (Sales Person / Delivery Boy)</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Enable this to create a real login account so they can sign in and view/update orders assigned to them.
                  </div>
                </div>
              </label>

              {createLoginAccount && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Portal Role *</label>
                    <select
                      value={portalRole}
                      onChange={e => setPortalRole(e.target.value as 'sales_person' | 'delivery_boy')}
                      className="w-full text-xs py-2.5 px-3 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800"
                    >
                      <option value="sales_person">Sales Person (Field Sales Portal)</option>
                      <option value="delivery_boy">Delivery Boy (Dispatch &amp; Delivery Portal)</option>
                    </select>
                  </div>
                  <Input
                    label="Login Email *"
                    type="email"
                    placeholder="staff@nexalus.com"
                    value={portalEmail}
                    onChange={e => setPortalEmail(e.target.value)}
                    required={createLoginAccount}
                  />
                  <Input
                    label="Login Password *"
                    type="password"
                    placeholder="Min 6 characters"
                    value={portalPassword}
                    onChange={e => setPortalPassword(e.target.value)}
                    required={createLoginAccount}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Mobile / Phone (Optional)"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={portalPhone}
                      onChange={e => setPortalPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSaving}
              className="w-full sm:w-auto justify-center"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSaving}
              className="w-full sm:w-auto justify-center bg-blue-600 hover:bg-blue-700 font-bold shadow-md shadow-blue-500/20"
            >
              {isSaving ? 'Saving...' : editingMember ? 'Update Member' : 'Add Team Member'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Remove Team Member"
        maxWidth="sm"
      >
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to remove <strong className="text-slate-900">{deleteCandidate?.name}</strong> from the team section? This action cannot be undone.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteCandidate(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Removing...' : 'Yes, Delete'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Created Portal Credentials Modal */}
      <Modal
        isOpen={Boolean(createdPortalCreds)}
        onClose={() => setCreatedPortalCreds(null)}
        title="Staff Portal Login Created"
        maxWidth="sm"
      >
        {createdPortalCreds && (
          <div className="p-6 space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
              <div className="font-black text-emerald-900 text-sm">{createdPortalCreds.name}</div>
              <div className="text-[11px] font-bold text-emerald-700">{createdPortalCreds.roleLabel}</div>
            </div>
            <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 font-mono">
              <div><span className="text-slate-500">Email:</span> <strong className="text-slate-900">{createdPortalCreds.email}</strong></div>
              <div><span className="text-slate-500">Password:</span> <strong className="text-slate-900">{createdPortalCreds.password}</strong></div>
              <div><span className="text-slate-500">Login URL:</span> <strong className="text-blue-700">/admin/login</strong></div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `Portal Login (${createdPortalCreds.roleLabel})\nEmail: ${createdPortalCreds.email}\nPassword: ${createdPortalCreds.password}`
                  );
                  success('Copied', 'Login credentials copied to clipboard.');
                }}
              >
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                Copy Credentials
              </Button>
              <Button type="button" variant="primary" onClick={() => setCreatedPortalCreds(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Member Profile & Login Credentials Detail Modal */}
      <Modal
        isOpen={Boolean(inspectMember)}
        onClose={() => setInspectMember(null)}
        title="Team Member Profile & Credentials"
        maxWidth="md"
      >
        {inspectMember && (() => {
          const linkedUser = usersList.find(
            u =>
              (inspectMember.portalUid && u.uid === inspectMember.portalUid) ||
              (inspectMember.loginEmail && u.email?.toLowerCase() === inspectMember.loginEmail.toLowerCase()) ||
              (u.displayName?.trim().toLowerCase() === inspectMember.name.trim().toLowerCase() &&
                u.role !== 'customer')
          );
          const displayEmail = inspectMember.loginEmail || linkedUser?.email || '';
          const displayPass = inspectMember.loginPassword || (linkedUser as any)?.createdPassword || '';
          const displayPhone = inspectMember.phone || linkedUser?.phone || '';

          return (
            <div className="p-6 space-y-5 text-xs">
              <div className="flex items-center gap-4">
                <img
                  src={inspectMember.image}
                  alt={inspectMember.name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-slate-200 shrink-0"
                />
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-900">{inspectMember.name}</h3>
                  <div className="text-xs font-bold text-blue-700 uppercase">{inspectMember.role}</div>
                  <div className="text-[11px] text-slate-500">{inspectMember.department}</div>
                </div>
              </div>

              {inspectMember.specialty && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
                  {inspectMember.specialty}
                </div>
              )}

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                  <span>Portal Login Credentials</span>
                </div>

                {displayEmail ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" /> Email
                      </span>
                      <strong className="font-mono text-slate-900">{displayEmail}</strong>
                    </div>
                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5" /> Password
                      </span>
                      <div className="flex items-center gap-2">
                        <strong className="font-mono text-slate-900">
                          {displayPass ? (showInspectPass ? displayPass : '••••••••') : 'Not stored (created earlier)'}
                        </strong>
                        {displayPass && (
                          <button
                            type="button"
                            onClick={() => setShowInspectPass(prev => !prev)}
                            className="text-slate-500 hover:text-slate-800 cursor-pointer"
                            title={showInspectPass ? 'Hide password' : 'Show password'}
                          >
                            {showInspectPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                    {displayPhone && (
                      <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5" /> Phone
                        </span>
                        <strong className="font-mono text-slate-900">{displayPhone}</strong>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-slate-500">
                    No portal login account linked to this team member yet.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                {displayEmail && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `Name: ${inspectMember.name}\nEmail: ${displayEmail}${displayPass ? `\nPassword: ${displayPass}` : ''}`
                      );
                      success('Copied', 'Profile credentials copied to clipboard.');
                    }}
                  >
                    <Copy className="w-3.5 h-3.5 mr-1.5" />
                    Copy Login
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const target = inspectMember;
                    setInspectMember(null);
                    openEditModal(target);
                  }}
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                  Edit Member
                </Button>
                <Button type="button" variant="primary" onClick={() => setInspectMember(null)}>
                  Close
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
