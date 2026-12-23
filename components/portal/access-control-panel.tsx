'use client'

import { useState } from 'react'
import { Check, LockKeyhole, Save } from 'lucide-react'
import type { RoleId } from '@/types'
import { getPermissions, ROLE_PERMISSION_LABELS, type Permission } from '@/lib/permissions'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const editableRoles: RoleId[] = ['state-admin', 'society-admin', 'ai-doctor', 'insurance-officer']

export function AccessControlPanel() {
  const [role, setRole] = useState<RoleId>('society-admin')
  const [saved, setSaved] = useState(false)
  const rolePermissions = getPermissions(role)
  const toggleable = Object.keys(ROLE_PERMISSION_LABELS) as Permission[]
  return <div className="flex flex-col gap-6"><Card><CardHeader><CardTitle>Role and permission management</CardTitle><CardDescription>Configure optional capabilities without changing mandatory authentication or global security boundaries.</CardDescription></CardHeader><CardContent className="flex flex-col gap-5"><div className="flex flex-wrap gap-2">{editableRoles.map((item) => <Button key={item} variant={role === item ? 'default' : 'outline'} size="sm" onClick={() => { setRole(item); setSaved(false) }}>{item.replaceAll('-', ' ')}</Button>)}</div><div className="grid gap-3 sm:grid-cols-2">{toggleable.map((permission) => { const enabled = rolePermissions.includes(permission); const protectedPermission = permission.startsWith('scope:') || permission === 'dashboard:view'; return <div key={permission} className="flex items-center justify-between rounded-xl border border-border p-4"><div><p className="font-medium capitalize">{ROLE_PERMISSION_LABELS[permission]}</p><p className="text-xs text-muted-foreground">{protectedPermission ? 'Required security boundary' : enabled ? 'Enabled by role default' : 'Optional capability'}</p></div>{protectedPermission ? <Badge variant="secondary"><LockKeyhole className="mr-1 size-3" />Protected</Badge> : <Button variant={enabled ? 'secondary' : 'outline'} size="sm" onClick={() => setSaved(false)}><Check className="mr-1 size-3" />{enabled ? 'Enabled' : 'Available'}</Button>}</div>})}</div><div className="flex items-center justify-between border-t border-border pt-4"><p className="text-sm text-muted-foreground">Changes are staged for the selected role in this demo.</p><Button onClick={() => setSaved(true)}>{saved ? <Check data-icon="inline-start" /> : <Save data-icon="inline-start" />}{saved ? 'Configuration staged' : 'Save configuration'}</Button></div></CardContent></Card></div>
}
