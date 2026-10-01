'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import toast from 'react-hot-toast'
import { Sparkles, User2, Building2, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { INDIAN_STATES } from '@/lib/utils'

type WorkspaceType = 'creator' | 'agency'

export default function OnboardingPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)

  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>('creator')
  const [workspaceName, setWorkspaceName] = useState('')
  const [creatorHandle, setCreatorHandle] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [stateVal, setStateVal] = useState('')
  const [gstRegistered, setGstRegistered] = useState(false)
  const [gstNumber, setGstNumber] = useState('')
  const [panNumber, setPanNumber] = useState('')

  useEffect(() => {
    async function loadWorkspace(attempt = 0) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('active_workspace_id, full_name')
        .single()

      if (profile?.active_workspace_id) {
        setWorkspaceId(profile.active_workspace_id)
        const { data: ws } = await supabase
          .from('workspaces')
          .select('name')
          .eq('id', profile.active_workspace_id)
          .single()
        if (ws) setWorkspaceName(ws.name)
        return
      }

      // Right after signup, the database trigger that creates a profile +
      // personal workspace can take a beat to finish. Rather than silently
      // leaving the form unusable, retry briefly before giving up.
      if (attempt < 5) {
        setTimeout(() => loadWorkspace(attempt + 1), 600)
      }
    }
    loadWorkspace()
  }, [])

  async function handleFinish() {
    if (!workspaceId) {
      toast.error('Something went wrong setting up your workspace. Please try again.')
      return
    }
    if (!workspaceName.trim()) {
      toast.error('Add a name before finishing setup.')
      setStep(2)
      return
    }
    setLoading(true)

    const { data: userData } = await supabase.auth.getUser()

    const { error: wsError } = await supabase
      .from('workspaces')
      .update({
        name: workspaceName,
        type: workspaceType,
        gst_registered: gstRegistered,
        gst_number: gstRegistered ? gstNumber : null,
        pan_number: panNumber,
        city,
        state: stateVal,
      })
      .eq('id', workspaceId)

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ creator_handle: creatorHandle, phone, city, state: stateVal })
      .eq('id', userData.user?.id)

    setLoading(false)

    if (wsError || profileError) {
      toast.error('Could not save your details. Please try again.')
      return
    }

    toast.success('You\'re all set! Let\'s add your first deal.')
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <span className="font-semibold text-ink-900 text-lg">CreatorFlow</span>
        </div>

        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className={cn(
              'h-1.5 rounded-full transition-all duration-300',
              s === step ? 'w-8 bg-brand-500' : s < step ? 'w-8 bg-brand-300' : 'w-8 bg-surface-200'
            )} />
          ))}
        </div>

        <div className="card p-7">
          {step === 1 && (
            <div className="animate-in">
              <Sparkles className="w-6 h-6 text-brand-500 mb-3" />
              <h1 className="text-xl font-semibold text-ink-900">How do you work with brands?</h1>
              <p className="text-sm text-ink-500 mt-1 mb-6">This decides how your workspace is set up. You can change this later.</p>

              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={() => setWorkspaceType('creator')}
                  className={cn(
                    'flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all',
                    workspaceType === 'creator' ? 'border-brand-500 bg-brand-50' : 'border-surface-200 hover:border-surface-300'
                  )}
                >
                  <User2 className={cn('w-5 h-5 mt-0.5', workspaceType === 'creator' ? 'text-brand-600' : 'text-ink-300')} />
                  <div>
                    <div className="font-medium text-ink-900">I'm an individual creator</div>
                    <div className="text-sm text-ink-500 mt-0.5">I manage my own brand deals directly.</div>
                  </div>
                  {workspaceType === 'creator' && <Check className="w-4 h-4 text-brand-600 ml-auto mt-1" />}
                </button>

                <button
                  onClick={() => setWorkspaceType('agency')}
                  className={cn(
                    'flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all',
                    workspaceType === 'agency' ? 'border-brand-500 bg-brand-50' : 'border-surface-200 hover:border-surface-300'
                  )}
                >
                  <Building2 className={cn('w-5 h-5 mt-0.5', workspaceType === 'agency' ? 'text-brand-600' : 'text-ink-300')} />
                  <div>
                    <div className="font-medium text-ink-900">I run an agency</div>
                    <div className="text-sm text-ink-500 mt-0.5">I manage deals on behalf of multiple creators.</div>
                  </div>
                  {workspaceType === 'agency' && <Check className="w-4 h-4 text-brand-600 ml-auto mt-1" />}
                </button>
              </div>

              <Button onClick={() => setStep(2)} className="w-full justify-center mt-6">
                Continue
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in">
              <h1 className="text-xl font-semibold text-ink-900">
                {workspaceType === 'agency' ? 'Set up your agency' : 'Set up your profile'}
              </h1>
              <p className="text-sm text-ink-500 mt-1 mb-6">This appears on your invoices and dashboard.</p>

              <div className="space-y-4">
                <div>
                  <Label>{workspaceType === 'agency' ? 'Agency name' : 'Your name / brand name'}</Label>
                  <Input value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} placeholder="e.g. Riya Creates" />
                </div>
                {workspaceType === 'creator' && (
                  <div>
                    <Label>Creator handle (optional)</Label>
                    <Input value={creatorHandle} onChange={(e) => setCreatorHandle(e.target.value)} placeholder="@riyacreates" />
                  </div>
                )}
                <div>
                  <Label>Phone number</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>City</Label>
                    <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Mumbai" />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Select value={stateVal} onChange={(e) => setStateVal(e.target.value)}>
                      <option value="">Select state</option>
                      {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="secondary" onClick={() => setStep(1)} className="flex-1 justify-center">Back</Button>
                <Button onClick={() => setStep(3)} className="flex-1 justify-center" disabled={!workspaceName}>Continue</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in">
              <h1 className="text-xl font-semibold text-ink-900">Tax details for invoicing</h1>
              <p className="text-sm text-ink-500 mt-1 mb-6">Used on your invoices. You can skip this and add it later.</p>

              <div className="space-y-4">
                <div>
                  <Label>PAN number (optional)</Label>
                  <Input value={panNumber} onChange={(e) => setPanNumber(e.target.value.toUpperCase())} placeholder="ABCDE1234F" maxLength={10} />
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-surface-200 cursor-pointer hover:bg-surface-50">
                  <input
                    type="checkbox"
                    checked={gstRegistered}
                    onChange={(e) => setGstRegistered(e.target.checked)}
                    className="w-4 h-4 rounded accent-brand-500"
                  />
                  <span className="text-sm text-ink-700">I'm registered for GST</span>
                </label>

                {gstRegistered && (
                  <div>
                    <Label>GST number</Label>
                    <Input value={gstNumber} onChange={(e) => setGstNumber(e.target.value.toUpperCase())} placeholder="22AAAAA0000A1Z5" maxLength={15} />
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="secondary" onClick={() => setStep(2)} className="flex-1 justify-center">Back</Button>
                <Button onClick={handleFinish} loading={loading} className="flex-1 justify-center">Finish setup</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
