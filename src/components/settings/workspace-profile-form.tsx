'use client'
import { useState, useEffect } from 'react'
import { Building2, MapPin, FileText } from 'lucide-react'
import { Input, Label, Select } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { updateWorkspaceProfile } from '@/lib/actions/workspace'
import { useWorkspace } from '@/hooks/use-workspace'
import { INDIAN_STATES } from '@/lib/utils'
import toast from 'react-hot-toast'

export function WorkspaceProfileForm({ canManage }: { canManage: boolean }) {
  const { workspace, refresh } = useWorkspace()
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [type, setType] = useState<'creator' | 'agency'>('creator')
  const [legalName, setLegalName] = useState('')
  const [panNumber, setPanNumber] = useState('')
  const [gstRegistered, setGstRegistered] = useState(false)
  const [gstNumber, setGstNumber] = useState('')
  const [addressLine1, setAddressLine1] = useState('')
  const [addressLine2, setAddressLine2] = useState('')
  const [city, setCity] = useState('')
  const [stateVal, setStateVal] = useState('')
  const [pincode, setPincode] = useState('')
  const [country, setCountry] = useState('India')

  useEffect(() => {
    if (!workspace) return
    setName(workspace.name || '')
    setType(workspace.type)
    setLegalName(workspace.legal_name || '')
    setPanNumber(workspace.pan_number || '')
    setGstRegistered(workspace.gst_registered)
    setGstNumber(workspace.gst_number || '')
    setAddressLine1(workspace.address_line1 || '')
    setAddressLine2(workspace.address_line2 || '')
    setCity(workspace.city || '')
    setStateVal(workspace.state || '')
    setPincode(workspace.pincode || '')
    setCountry(workspace.country || 'India')
  }, [workspace])

  async function handleSave() {
    if (!name.trim()) {
      toast.error('Workspace name is required')
      return
    }
    setSaving(true)
    const result = await updateWorkspaceProfile({
      name,
      type,
      legal_name: legalName || null,
      gst_registered: gstRegistered,
      gst_number: gstRegistered ? gstNumber || null : null,
      pan_number: panNumber || null,
      address_line1: addressLine1 || null,
      address_line2: addressLine2 || null,
      city: city || null,
      state: stateVal || null,
      pincode: pincode || null,
      country,
    })
    setSaving(false)

    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success('Workspace profile updated')
    refresh()
  }

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-surface-200">
          <Building2 className="w-4 h-4 text-ink-500" />
          <h3 className="text-sm font-semibold text-ink-900">Workspace identity</h3>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>{type === 'agency' ? 'Agency name' : 'Your name / brand name'}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} disabled={!canManage} placeholder="e.g. Riya Creates" />
            </div>
            <div>
              <Label>Workspace type</Label>
              <Select value={type} onChange={(e) => setType(e.target.value as 'creator' | 'agency')} disabled={!canManage}>
                <option value="creator">Individual creator</option>
                <option value="agency">Agency</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Legal name (appears on invoices)</Label>
            <Input
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              disabled={!canManage}
              placeholder="e.g. Riya Sharma or Riya Creates Pvt Ltd"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-surface-200">
          <FileText className="w-4 h-4 text-ink-500" />
          <h3 className="text-sm font-semibold text-ink-900">Tax details</h3>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <Label>PAN number</Label>
            <Input
              value={panNumber}
              onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
              disabled={!canManage}
              placeholder="ABCDE1234F"
              maxLength={10}
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-surface-200 cursor-pointer hover:bg-surface-50">
            <input
              type="checkbox"
              checked={gstRegistered}
              onChange={(e) => setGstRegistered(e.target.checked)}
              disabled={!canManage}
              className="w-4 h-4 rounded accent-brand-500"
            />
            <span className="text-sm text-ink-700">Registered for GST</span>
          </label>

          {gstRegistered && (
            <div>
              <Label>GST number</Label>
              <Input
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                disabled={!canManage}
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
              />
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-surface-200">
          <MapPin className="w-4 h-4 text-ink-500" />
          <h3 className="text-sm font-semibold text-ink-900">Billing address</h3>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <Label>Address line 1</Label>
            <Input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} disabled={!canManage} placeholder="Flat / building / street" />
          </div>
          <div>
            <Label>Address line 2 (optional)</Label>
            <Input value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} disabled={!canManage} placeholder="Area / landmark" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} disabled={!canManage} placeholder="Mumbai" />
            </div>
            <div>
              <Label>State</Label>
              <Select value={stateVal} onChange={(e) => setStateVal(e.target.value)} disabled={!canManage}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Pincode</Label>
              <Input value={pincode} onChange={(e) => setPincode(e.target.value)} disabled={!canManage} placeholder="400001" maxLength={6} />
            </div>
            <div>
              <Label>Country</Label>
              <Input value={country} onChange={(e) => setCountry(e.target.value)} disabled={!canManage} />
            </div>
          </div>
        </div>
      </div>

      {canManage ? (
        <div className="flex justify-end">
          <Button onClick={handleSave} loading={saving}>Save changes</Button>
        </div>
      ) : (
        <p className="text-xs text-ink-300 text-center">
          Only workspace owners and admins can edit workspace details.
        </p>
      )}
    </div>
  )
}
