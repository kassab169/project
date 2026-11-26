'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Users as UsersIcon,
  X,
} from 'lucide-react';
import { PaginationBar } from '@/components/PaginationBar';
import { useCobra } from '@/context/CobraContext';
import type { PermissionKey, RoleRecord } from '@/types/mikrotik';

export default function RolesPage() {
  const {
    roles,
    permissionsMeta,
    hasPermission,
    loadRoles,
    createRole,
    updateRole,
    deleteRole,
    notify,
  } = useCobra();

  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Create/Edit Role Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<PermissionKey[]>([]);
  const [saving, setSaving] = useState(false);

  // Delete inline confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const canManage = hasPermission('users.manage');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingList(true);
      try {
        await loadRoles();
      } catch (err) {
        if (active) {
          notify(
            err instanceof Error
              ? err.message
              : 'تعذر جلب الأدوار ومصفوفة الصلاحيات',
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
  }, [loadRoles, notify]);

  const allPermissionKeys = useMemo<PermissionKey[]>(() => {
    if (!permissionsMeta) return [];
    return permissionsMeta.permissionGroups.flatMap((g) =>
      g.items.map((i) => i.key),
    );
  }, [permissionsMeta]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((r) => {
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q)
      );
    });
  }, [roles, search]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const paginatedRoles = filteredRoles.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const openCreateModal = () => {
    setEditingRole(null);
    setName('');
    setDescription('');
    setSelectedPerms(['dashboard.view']);
    setEditorOpen(true);
  };

  const openEditModal = (r: RoleRecord) => {
    setEditingRole(r);
    setName(r.name);
    setDescription(r.description);
    setSelectedPerms(r.permissions);
    setEditorOpen(true);
  };

  const isSuperAdminRole = editingRole?.slug === 'super_admin';

  const togglePerm = (perm: PermissionKey) => {
    if (isSuperAdminRole) return;
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const toggleGroup = (groupKeys: PermissionKey[]) => {
    if (isSuperAdminRole) return;
    const allChecked = groupKeys.every((k) => selectedPerms.includes(k));
    if (allChecked) {
      setSelectedPerms((prev) => prev.filter((k) => !groupKeys.includes(k)));
    } else {
      setSelectedPerms((prev) => Array.from(new Set([...prev, ...groupKeys])));
    }
  };

  const handleSelectAll = () => {
    if (isSuperAdminRole) return;
    setSelectedPerms(allPermissionKeys);
  };

  const handleClearAll = () => {
    if (isSuperAdminRole) return;
    setSelectedPerms([]);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editingRole) {
        await updateRole(editingRole.id, {
          name: name.trim(),
          description: description.trim(),
          permissions: isSuperAdminRole ? allPermissionKeys : selectedPerms,
        });
      } else {
        await createRole({
          name: name.trim(),
          description: description.trim(),
          permissions: selectedPerms,
        });
      }
      setEditorOpen(false);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذر حفظ الدور الوظيفي',
        'err',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (id: string) => {
    try {
      await deleteRole(id);
      setConfirmDeleteId(null);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'تعذر حذف الدور الوظيفي',
        'err',
      );
    }
  };

  const totalAssignedUsers = roles.reduce((acc, r) => acc + r.usersCount, 0);
  const customRolesCount = roles.filter((r) => !r.isSystem).length;
  const totalPermsAvailable = allPermissionKeys.length || 17;

  return (
    <div className="space-y-6">
      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>إجمالي الأدوار الوظيفية</span>
            <Shield className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {roles.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            قوالب صلاحيات جاهزة للاختيار
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>الأدوار القابلة للتخصيص</span>
            <CheckSquare className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {customRolesCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            تُعدل صلاحياتها من المصفوفة
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>بنود مصفوفة الصلاحيات</span>
            <KeyRound className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalPermsAvailable}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            صلاحية تفصيلية عبر {permissionsMeta?.permissionGroups.length ?? 8}{' '}
            أقسام
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>الحسابات المربوطة بالأدوار</span>
            <UsersIcon className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {totalAssignedUsers}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            تتحدث صلاحياتهم تلقائياً عند تعديل الدور
          </div>
        </div>
      </div>

      {/* Controls & Roles Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-sm min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بمسمى الدور الوظيفي أو الوصف..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <Link
              href="/users"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <UsersIcon className="w-3.5 h-3.5 text-emerald-500" />
              الانتقال لإدارة المستخدمين
            </Link>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة دور وظيفي جديد
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6 font-medium">مسمى الدور الوظيفي</th>
                <th className="py-3 px-4 font-medium">الوصف</th>
                <th className="py-3 px-4 font-medium">نطاق الصلاحيات</th>
                <th className="py-3 px-4 font-medium">المستخدمون المرتبطون</th>
                <th className="py-3 px-4 font-medium">آخر تحديث</th>
                {canManage && (
                  <th className="py-3 px-6 font-medium text-left">إجراءات</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {loadingList ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    جاري تحميل الأدوار ومصفوفة الصلاحيات...
                  </td>
                </tr>
              ) : paginatedRoles.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    لا توجد أدوار مطابقة للبحث الحالي
                  </td>
                </tr>
              ) : (
                paginatedRoles.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        {r.isSystem ? (
                          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span>{r.name}</span>
                      </div>
                      <div
                        className="text-[11px] text-slate-400 font-mono mt-0.5"
                        dir="ltr"
                      >
                        {r.slug}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-[280px]">
                      {r.description || '—'}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                      {r.slug === 'super_admin'
                        ? `كامل الصلاحيات (${totalPermsAvailable}/${totalPermsAvailable})`
                        : `${r.permissions.length} / ${totalPermsAvailable} صلاحية`}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {r.usersCount} مستخدم
                    </td>

                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(r.updatedAt).toLocaleDateString('ar-EG')}
                    </td>

                    {canManage && (
                      <td className="py-3.5 px-6 text-left">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            تعديل المصفوفة
                          </button>

                          {r.isSystem ? (
                            <span
                              title="دور أساسي محمي لا يمكن حذفه"
                              className="rounded-md border border-slate-200 dark:border-slate-800 p-1.5 text-slate-400 cursor-not-allowed"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          ) : confirmDeleteId === r.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteRole(r.id)}
                              className="rounded-md bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                            >
                              تأكيد الحذف
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={r.usersCount > 0}
                              onClick={() => setConfirmDeleteId(r.id)}
                              title={
                                r.usersCount > 0
                                  ? 'مرتبط بمستخدمين حاليين — انقل المستخدمين لدور آخر أولاً'
                                  : 'حذف الدور الوظيفي'
                              }
                              className="rounded-md border border-rose-500/30 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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
          totalItems={filteredRoles.length}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Create / Edit Role & Detailed Permissions Matrix Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRole
                    ? `تعديل مصفوفة الصلاحيات: ${editingRole.name}`
                    : 'إضافة دور وظيفي جديد (قالب صلاحيات جاهز)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  خصص مسمى الدور الوظيفي والصلاحيات الدقيقة المسموح بها ليتم اختيارها مباشرة في إدارة المستخدمين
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
              onSubmit={handleSaveRole}
              className="p-6 space-y-6 max-h-[78vh] overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    مسمى الدور الوظيفي
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مشرف شيفت مسائي"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    وصف الدور الوظيفي (اختياري)
                  </label>
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="مهام ومسؤوليات هذا الدور..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Granular Permissions Matrix */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      مصفوفة الصلاحيات التفصيلية ({selectedPerms.length} /{' '}
                      {totalPermsAvailable})
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isSuperAdminRole
                        ? 'دور المدير العام يملك جميع الصلاحيات تلقائياً ولا يمكن تقليصها'
                        : 'حدد الصلاحيات المسموح بها لهذا الدور — تُطبق تلقائياً على جميع المستخدمين المختارين له'}
                    </div>
                  </div>

                  {!isSuperAdminRole && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                      >
                        تحديد الكل
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        إلغاء الكل
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {permissionsMeta?.permissionGroups.map((group) => {
                    const groupKeys = group.items.map((i) => i.key);
                    const allGroupChecked =
                      isSuperAdminRole ||
                      groupKeys.every((k) => selectedPerms.includes(k));
                    return (
                      <div
                        key={group.group}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {group.group}
                          </span>
                          {!isSuperAdminRole && (
                            <button
                              type="button"
                              onClick={() => toggleGroup(groupKeys)}
                              className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              {allGroupChecked ? 'إلغاء القسم' : 'تحديد القسم'}
                            </button>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {group.items.map((item) => {
                            const checked =
                              isSuperAdminRole ||
                              selectedPerms.includes(item.key);
                            return (
                              <label
                                key={item.key}
                                className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  disabled={isSuperAdminRole}
                                  checked={checked}
                                  onChange={() => togglePerm(item.key)}
                                  className="accent-emerald-600 w-3.5 h-3.5 shrink-0"
                                />
                                <span>{item.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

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
                    : editingRole
                      ? 'حفظ تعديلات الدور والمصفوفة'
                      : 'إنشاء الدور الوظيفي'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
