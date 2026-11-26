'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Ban,
  Check,
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users as UsersIcon,
  X,
} from 'lucide-react';
import { PaginationBar } from '@/components/PaginationBar';
import { useCobra } from '@/context/CobraContext';
import type { AuthUser, UserRole } from '@/types/mikrotik';

const FALLBACK_ROLE_LABELS: Record<string, string> = {
  super_admin: 'المدير العام (كامل الصلاحيات)',
  network_engineer: 'مهندس شبكات MikroTik',
  cashier: 'كاشير ومبيعات الكروت',
  venue_partner: 'شريك / مدير موقع',
  viewer: 'مراقب تقارير فقط',
};

export default function UsersPage() {
  const {
    db,
    user: currentUser,
    users,
    roles,
    permissionsMeta,
    hasPermission,
    loadUsers,
    createUser,
    updateUser,
    resetUserPassword,
    deleteUser,
    notify,
  } = useCobra();

  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Create/Edit Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('cashier');
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<AuthUser | null>(null);
  const [resetPwd, setResetPwd] = useState('');
  const [resetting, setResetting] = useState(false);

  // Delete inline confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const canManage = hasPermission('users.manage');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingList(true);
      try {
        await loadUsers();
      } catch (err) {
        if (active) {
          notify(
            err instanceof Error ? err.message : 'تعذر جلب قائمة المستخدمين',
            'err',
          );
        }
      } finally {
        if (active) setLoadingList(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadUsers, notify]);

  const roleMap = useMemo(() => {
    const map = new Map<string, (typeof roles)[number]>();
    for (const r of roles) {
      map.set(r.slug, r);
    }
    return map;
  }, [roles]);

  const getRoleName = (slug: string, explicit?: string) =>
    explicit || roleMap.get(slug)?.name || FALLBACK_ROLE_LABELS[slug] || slug;

  const selectedRoleRecord = useMemo(
    () => roleMap.get(role) || roles[0] || null,
    [role, roleMap, roles],
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [users, search, roleFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  const paginatedUsers = filteredUsers.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const defaultCreateRoleSlug = useMemo(() => {
    const cashier = roles.find((r) => r.slug === 'cashier');
    if (cashier) return cashier.slug;
    const nonSuper = roles.find((r) => r.slug !== 'super_admin');
    return nonSuper?.slug || roles[0]?.slug || 'cashier';
  }, [roles]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName('');
    setUsername('');
    setPassword('');
    setEmail('');
    setPhone('');
    setRole(defaultCreateRoleSlug);
    setSelectedSites([]);
    setIsActive(true);
    setEditorOpen(true);
  };

  const openEditModal = (u: AuthUser) => {
    setEditingUser(u);
    setFullName(u.fullName);
    setUsername(u.username);
    setPassword('');
    setEmail(u.email);
    setPhone(u.phone);
    setRole(u.role);
    setSelectedSites(u.allowedSiteIds);
    setIsActive(u.isActive);
    setEditorOpen(true);
  };

  const toggleSite = (siteId: string) => {
    setSelectedSites((prev) =>
      prev.includes(siteId)
        ? prev.filter((id) => id !== siteId)
        : [...prev, siteId],
    );
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        await updateUser(editingUser.id, {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          allowedSiteIds: selectedSites,
          isActive,
        });
      } else {
        await createUser({
          fullName: fullName.trim(),
          username: username.trim(),
          password,
          email: email.trim(),
          phone: phone.trim(),
          role,
          allowedSiteIds: selectedSites,
          isActive,
        });
      }
      setEditorOpen(false);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذر حفظ بيانات المستخدم',
        'err',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    try {
      await resetUserPassword(resetTarget.id, resetPwd);
      setResetTarget(null);
      setResetPwd('');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذر تحديث كلمة المرور',
        'err',
      );
    } finally {
      setResetting(false);
    }
  };

  const handleToggleActive = async (u: AuthUser) => {
    try {
      await updateUser(u.id, { isActive: !u.isActive });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذر تغيير حالة الحساب',
        'err',
      );
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await deleteUser(id);
      setConfirmDeleteId(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر حذف المستخدم', 'err');
    }
  };

  const activeCount = users.filter((u) => u.isActive).length;
  const adminAndEngCount = users.filter(
    (u) => u.role === 'super_admin' || u.role === 'network_engineer',
  ).length;

  const siteNameById = (id: string) =>
    db?.sites.find((s) => s.id === id)?.name || id;

  const totalPermsAvailable = useMemo(
    () =>
      permissionsMeta?.permissionGroups.reduce(
        (acc, g) => acc + g.items.length,
        0,
      ) || 17,
    [permissionsMeta],
  );

  return (
    <div className="space-y-6">
      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>إجمالي المستخدمين</span>
            <UsersIcon className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {users.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            حسابات مُنشأة من داخل النظام فقط
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>الحسابات النشطة</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {activeCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {users.length - activeCount} حسابات معطلة مؤقتاً
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>قوالب الأدوار المتاحة</span>
            <Shield className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {roles.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            تُدار من شاشة الأدوار والصلاحيات
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>الإدارة ومهندسو الشبكات</span>
            <KeyRound className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {adminAndEngCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {users.length - adminAndEngCount} موظفون وشركاء فروع
          </div>
        </div>
      </div>

      {/* Controls & Users Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-xs min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو اسم المستخدم أو الإيميل..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">جميع الأدوار الوظيفية</option>
              {roles.map((r) => (
                <option key={r.id} value={r.slug}>
                  {r.name}
                </option>
              ))}
            </select>

            <Link
              href="/roles"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              تخصيص مصفوفة الصلاحيات
            </Link>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة مستخدم جديد
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6 font-medium">المستخدم</th>
                <th className="py-3 px-4 font-medium">الدور الوظيفي</th>
                <th className="py-3 px-4 font-medium">الصلاحيات الموروثة</th>
                <th className="py-3 px-4 font-medium">نطاق الفروع</th>
                <th className="py-3 px-4 font-medium">الحالة</th>
                <th className="py-3 px-4 font-medium">آخر دخول</th>
                {canManage && (
                  <th className="py-3 px-6 font-medium text-left">إجراءات</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {loadingList ? (
                <tr>
                  <td
                    colSpan={canManage ? 7 : 6}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    جاري تحميل قائمة المستخدمين...
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 7 : 6}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    لا توجد حسابات مطابقة للبحث الحالي
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {u.fullName}
                        {currentUser?.id === u.id && (
                          <span className="mr-2 text-[11px] font-normal text-emerald-600 dark:text-emerald-400">
                            (حسابك الحالي)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        @{u.username}
                        {u.email ? ` · ${u.email}` : ''}
                        {u.phone ? ` · ${u.phone}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-200 font-medium">
                      {getRoleName(u.role, u.roleName)}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {u.role === 'super_admin'
                        ? `كامل الصلاحيات (${totalPermsAvailable}/${totalPermsAvailable})`
                        : `${u.permissions.length} / ${totalPermsAvailable} صلاحية`}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-[200px] truncate">
                      {u.role === 'super_admin' || u.allowedSiteIds.length === 0
                        ? 'جميع المواقع'
                        : u.allowedSiteIds.map(siteNameById).join('، ')}
                    </td>

                    <td className="py-3.5 px-4">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          نشط
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                          <Ban className="w-3.5 h-3.5" />
                          معطل
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleDateString('ar-EG')
                        : 'لم يدخل بعد'}
                    </td>

                    {canManage && (
                      <td className="py-3.5 px-6 text-left">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="تعديل بيانات ودور المستخدم"
                            className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            تعديل
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(u);
                              setResetPwd('');
                            }}
                            title="إعادة تعيين كلمة المرور"
                            className="rounded-md border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:border-emerald-500/60 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {currentUser?.id !== u.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleActive(u)}
                                className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                {u.isActive ? 'تعطيل' : 'تفعيل'}
                              </button>

                              {confirmDeleteId === u.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="rounded-md bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                                >
                                  تأكيد الحذف
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(u.id)}
                                  title="حذف المستخدم"
                                  className="rounded-md border border-rose-500/30 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          totalItems={filteredUsers.length}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Create / Edit User Modal (Select Role Template from Roles CRUD) */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingUser
                    ? `تعديل حساب: ${editingUser.fullName}`
                    : 'إنشاء مستخدم جديد داخل النظام'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  أدخل بيانات الحساب واختر الدور الوظيفي من مصفوفة الصلاحيات الجاهزة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveUser}
              className="p-6 space-y-6 max-h-[78vh] overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    الاسم الكامل
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: أحمد مصطفى"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    اسم المستخدم (للدخول)
                  </label>
                  <input
                    required
                    disabled={Boolean(editingUser)}
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ahmed.cashier"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none disabled:opacity-60"
                  />
                </div>

                {!editingUser && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      كلمة المرور الأولية
                    </label>
                    <input
                      required
                      dir="ltr"
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6 أحرف على الأقل"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      مسمى الدور الوظيفي (قالب صلاحيات جاهز)
                    </label>
                    <Link
                      href="/roles"
                      onClick={() => setEditorOpen(false)}
                      className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      تعديل القوالب
                    </Link>
                  </div>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.slug}>
                        {r.name} ({r.permissions.length} صلاحية)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    البريد الإلكتروني (اختياري — لتسجيل الدخول)
                  </label>
                  <input
                    dir="ltr"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@cobra.local"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    رقم الهاتف (اختياري)
                  </label>
                  <input
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01009402280"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    حالة الحساب
                  </label>
                  <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      الحساب نشط ومسموح له بتسجيل الدخول
                    </span>
                  </label>
                </div>
              </div>

              {/* Read-Only Role Permissions Summary Preview */}
              {selectedRoleRecord && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-emerald-500" />
                        <span>صلاحيات الدور المختار: {selectedRoleRecord.name}</span>
                      </div>
                      {selectedRoleRecord.description && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {selectedRoleRecord.description}
                        </div>
                      )}
                    </div>
                    <span className="font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                      {selectedRoleRecord.permissions.length} /{' '}
                      {totalPermsAvailable}
                    </span>
                  </div>

                  {selectedRoleRecord.permissions.length === 0 ? (
                    <div className="text-xs text-amber-600 dark:text-amber-400">
                      هذا الدور لا يحتوي على أي صلاحيات حالياً — يمكنك إضافة صلاحيات له من شاشة الأدوار والصلاحيات.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {permissionsMeta?.permissionGroups.flatMap((g) =>
                        g.items
                          .filter((item) =>
                            selectedRoleRecord.permissions.includes(item.key),
                          )
                          .map((item) => (
                            <div
                              key={item.key}
                              className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </div>
                          )),
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Site Scope Selection */}
              {role !== 'super_admin' && db && db.sites.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        تقييد الحساب بمواقع محددة (اختياري)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        اتركه بدون تحديد للسماح بالوصول لجميع الكافيهات والنوادي
                      </div>
                    </div>
                    {selectedSites.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedSites([])}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        فتح جميع المواقع
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {db.sites.map((site) => (
                      <label
                        key={site.id}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <input
                          type="checkbox"
                          checked={selectedSites.includes(site.id)}
                          onChange={() => toggleSite(site.id)}
                          className="accent-emerald-600 w-4 h-4"
                        />
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {site.name}
                        </span>
                        <span className="text-[11px] text-slate-400 mr-auto">
                          {site.city}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {saving
                    ? 'جاري الحفظ...'
                    : editingUser
                      ? 'حفظ التعديلات'
                      : 'إنشاء الحساب'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Reset User Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                تعيين كلمة مرور جديدة ({resetTarget.fullName})
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  كلمة المرور الجديدة
                </label>
                <input
                  required
                  dir="ltr"
                  type="password"
                  minLength={6}
                  value={resetPwd}
                  onChange={(e) => setResetPwd(e.target.value)}
                  placeholder="6 أحرف على الأقل"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {resetting ? 'جاري التحديث...' : 'حفظ كلمة المرور'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
