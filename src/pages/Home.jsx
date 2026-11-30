import React, { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Filter, Users, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer, DrawerContent, DrawerHeader, DrawerTitle,
} from "@/components/ui/drawer";
import Sidebar from "@/components/crm/Sidebar";
import MetricStrip from "@/components/crm/MetricStrip";
import LeadKanban from "@/components/crm/LeadKanban";
import MobileStageView from "@/components/crm/MobileStageView";
import LeadInspector from "@/components/crm/LeadInspector";
import NewLeadDialog from "@/components/crm/NewLeadDialog";
import { STAGES, STAGE_MAP, followUpBucket, isFollowUpLocked, hidesFollowUpDate, toWorkingDayInput } from "@/lib/crmConstants";
import { moveSundayFollowUps } from "@/lib/leadSync";
import { logActivity, logLeadChanges } from "@/lib/communication";
import { matchCustomer } from "@/lib/customerSearch";
import useReps from "@/hooks/useReps";
import RepsManager from "@/components/crm/RepsManager";
import LeadsTable from "@/components/crm/LeadsTable";
import ReportsView from "@/components/crm/ReportsView";
import SettingsView from "@/components/crm/SettingsView";
import HelpDialog from "@/components/crm/HelpDialog";
import FollowUpsView from "@/components/crm/FollowUpsView";
import MobileNav from "@/components/crm/MobileNav";
import useCurrentUser from "@/hooks/useCurrentUser";
import ImportLeadsDialog from "@/components/crm/ImportLeadsDialog";
import ExportLeadsMenu from "@/components/crm/ExportLeadsMenu";
import MeetingScheduler from "@/components/crm/MeetingScheduler";
import MeetingsWidget from "@/components/crm/MeetingsWidget";
import MeetingsBoard from "@/components/crm/MeetingsBoard";
import LeadSearchBox from "@/components/crm/LeadSearchBox";
import { motion } from "framer-motion";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

const VIEW_TITLES = {
  pipeline: { title: "Sales Pipeline", subtitle: "Vais CRM — Lead Management" },
  followups: { title: "Follow-Ups", subtitle: "Reminders and scheduled activity" },
  leads: { title: "Leads", subtitle: "All leads and contacts" },
  meetings: { title: "Meetings", subtitle: "45-minute slots · Mon–Sat, 9:00 AM – 6:00 PM (closed Sundays)" },
  reports: { title: "Reports", subtitle: "Pipeline performance" },
  settings: { title: "Settings", subtitle: "Workspace and account" },
};

export default function Home() {
  const { toast } = useToast();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [repFilter, setRepFilter] = useState("all");
  const [newOpen, setNewOpen] = useState(false);
  const [mobileStage, setMobileStage] = useState("new");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [repsOpen, setRepsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [view, setView] = useState("pipeline");
  const [helpOpen, setHelpOpen] = useState(false);
  const { reps, addRep, updateRep, deleteRep } = useReps();
  const { isAdmin } = useCurrentUser();

  const loadLeads = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Lead.list("-updated_date", 200);
      setLeads(await moveSundayFollowUps(data));
    } catch (e) {
      toast({ title: "Failed to load leads", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Pulls the saved leads straight back from the database so the Follow-Ups
  // list, the Pipeline and the metrics always show the latest information.
  const refreshLeads = () => {
    base44.entities.Lead.list("-updated_date", 200).then(setLeads).catch(() => {});
  };

  useEffect(() => { loadLeads(); }, []);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      // Same matching rules as the search box: mobile, name, company or requirement.
      const matchesSearch = !search.trim() || !!matchCustomer(l, search);
      const matchesRep = repFilter === "all" || l.assigned_to === repFilter;
      return matchesSearch && matchesRep;
    });
  }, [leads, search, repFilter]);

  const dueFollowUps = useMemo(
    () => leads.filter((l) => !isFollowUpLocked(l) && ["overdue", "today"].includes(followUpBucket(l.next_follow_up))).length,
    [leads]
  );

  const handleCreate = async (data) => {
    try {
      const created = await base44.entities.Lead.create(data);
      setLeads((prev) => [created, ...prev]);
      toast({ title: "Lead created", description: created.name });
    } catch (e) {
      toast({ title: "Failed to create lead", variant: "destructive" });
    }
  };

  const handleUpdate = async (updated) => {
    // Won deals and delivered projects carry no follow-up; otherwise a Sunday rolls to the next office day.
    const payload = {
      ...updated,
      next_follow_up: hidesFollowUpDate(updated) ? "" : toWorkingDayInput(updated.next_follow_up),
    };
    try {
      const previous = leads.find((l) => l.id === payload.id);
      const saved = await base44.entities.Lead.update(payload.id, payload);
      setLeads((prev) => prev.map((l) => (l.id === saved.id ? saved : l)));
      setSelected(saved);
      toast({ title: "Lead updated" });
      // Keep a permanent history of every edit, including new remarks and requirements.
      if (previous) logLeadChanges(previous, saved).catch(() => {});
      refreshLeads();
    } catch (e) {
      toast({ title: "Failed to update lead", variant: "destructive" });
    }
  };

  // Completing a follow-up already saved the lead — keep the lists in sync.
  const handleFollowUpComplete = (updated) => {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    setSelected((s) => (s && s.id === updated.id ? updated : s));
    refreshLeads();
  };

  const handleStageChange = async (leadId, newStage) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    // Marking a deal won or delivered clears its follow-up so no reminder is generated.
    const changes = hidesFollowUpDate({ stage: newStage }) ? { stage: newStage, next_follow_up: "" } : { stage: newStage };
    const updated = { ...lead, ...changes };
    setLeads((prev) => prev.map((l) => (l.id === leadId ? updated : l)));
    try {
      const saved = await base44.entities.Lead.update(leadId, changes);
      setLeads((prev) => prev.map((l) => (l.id === saved.id ? saved : l)));
      if (selected?.id === leadId) setSelected(saved);
      if (lead.stage !== newStage) {
        logActivity({
          lead,
          type: "note",
          summary: `Stage changed from ${STAGE_MAP[lead.stage]?.label || lead.stage} to ${STAGE_MAP[newStage]?.label || newStage}`,
        }).catch(() => {});
      }
    } catch (e) {
      toast({ title: "Failed to move lead", variant: "destructive" });
      loadLeads();
    }
  };

  const handleAssign = async (leadId, repName) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, assigned_to: repName } : l)));
    setSelected((s) => (s && s.id === leadId ? { ...s, assigned_to: repName } : s));
    try {
      await base44.entities.Lead.update(leadId, { assigned_to: repName });
      toast({ title: "Lead assigned", description: repName });
    } catch (e) {
      toast({ title: "Failed to assign lead", variant: "destructive" });
      loadLeads();
    }
  };

  const handleDelete = async (lead) => {
    try {
      await base44.entities.Lead.delete(lead.id);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setSelected(null);
      setMobileOpen(false);
      toast({ title: "Lead deleted" });
    } catch (e) {
      toast({ title: "Failed to delete lead", variant: "destructive" });
    }
  };

  const selectLead = (lead) => {
    setSelected(lead);
    setMobileOpen(true);
  };

  const openLead = (lead) => {
    setSelected(lead);
    if (window.innerWidth < 1024) setMobileOpen(true);
  };

  // Picking a search result jumps straight into that lead's update panel.
  const handleSearchSelect = (lead) => {
    openLead(lead);
    setSearch("");
  };

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden">
      <Sidebar view={view} onNavigate={setView} onHelp={() => setHelpOpen(true)} followUpCount={dueFollowUps} isAdmin={isAdmin} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="shrink-0 bg-white border-b border-[#E2E8F0] px-4 md:px-6 py-2.5 md:py-3 flex items-center gap-2 md:gap-3">
          <div className="md:hidden w-14 h-8 rounded-md overflow-hidden bg-white shrink-0">
            <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full" />
          </div>
          <div className="min-w-0 flex-1 md:flex-none">
            <h1 className="font-heading font-bold text-[#0F172A] text-base md:text-xl leading-tight truncate">{VIEW_TITLES[view].title}</h1>
            <p className="hidden md:block text-xs text-[#64748B] mt-0.5">{VIEW_TITLES[view].subtitle}</p>
          </div>
          <div className="hidden md:flex items-center gap-2 md:gap-3 flex-1 justify-end min-w-0">
            <LeadSearchBox
              leads={leads}
              value={search}
              onChange={setSearch}
              onSelect={handleSearchSelect}
              placeholder="Search name, mobile, company or requirement…"
              className="flex-1 max-w-md"
            />
            <div className="relative shrink-0">
              <Filter size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
              <select
                value={repFilter}
                onChange={(e) => setRepFilter(e.target.value)}
                className="h-9 pl-8 pr-7 text-sm rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All reps</option>
                {reps.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
              </select>
            </div>
            <ExportLeadsMenu leads={filtered} />
            <Button
              variant="outline"
              size="icon"
              title="Import leads from Excel"
              onClick={() => setImportOpen(true)}
              className="shrink-0"
            >
              <Upload size={16} />
            </Button>
            {isAdmin && (
              <Button variant="outline" onClick={() => setRepsOpen(true)} className="gap-1.5 shrink-0" title="Manage sales team">
                <Users size={16} />
                <span className="hidden lg:inline">Team</span>
              </Button>
            )}
          </div>
          <Button onClick={() => setNewOpen(true)} className="bg-primary hover:bg-primary/90 gap-1.5 shrink-0">
            <Plus size={16} />
            <span className="hidden sm:inline">New Lead</span>
          </Button>
        </header>

        {/* Mobile toolbar — search, rep filter, export and import */}
        <div className="md:hidden shrink-0 px-4 pt-3 space-y-2">
          <LeadSearchBox
            leads={leads}
            value={search}
            onChange={setSearch}
            onSelect={handleSearchSelect}
            placeholder="Search name, mobile, company or requirement…"
          />
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Filter size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
              <select
                value={repFilter}
                onChange={(e) => setRepFilter(e.target.value)}
                className="h-9 w-full pl-8 pr-7 text-sm rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All reps</option>
                {reps.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
              </select>
            </div>
            <ExportLeadsMenu leads={filtered} />
            <Button
              variant="outline"
              size="icon"
              title="Import leads from Excel"
              onClick={() => setImportOpen(true)}
              className="shrink-0"
            >
              <Upload size={16} />
            </Button>
            {isAdmin && (
              <Button variant="outline" size="icon" title="Manage sales team" onClick={() => setRepsOpen(true)} className="shrink-0">
                <Users size={16} />
              </Button>
            )}
          </div>
        </div>

        {/* Metrics */}
        {(view === "pipeline" || view === "leads" || view === "followups") && (
          <div className="px-4 md:px-6 pt-4 shrink-0">
            <MetricStrip leads={filtered} />
          </div>
        )}

        {/* Dashboard meetings widget */}
        {view === "pipeline" && (
          <div className="hidden md:block px-4 md:px-6 pt-4 shrink-0">
            <MeetingsWidget leads={leads} onViewLead={openLead} onViewAll={() => setView("meetings")} />
          </div>
        )}

        {/* Body */}
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="flex-1 min-h-0 flex flex-col"
        >
        {view === "pipeline" && (
        <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
          {/* Desktop Kanban */}
          <div className="hidden md:flex flex-1 min-w-0 min-h-0 px-6 pb-4">
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
              </div>
            ) : (
              <LeadKanban leads={filtered} onSelect={setSelected} selected={selected} onStageChange={handleStageChange} />
            )}
          </div>

          {/* Mobile stage view */}
          <div className="md:hidden flex-1 min-h-0 flex flex-col px-4 pb-24">
            {/* Stage swipe tabs */}
            <div className="flex gap-2 pb-3 overflow-x-auto scrollbar-thin -mx-4 px-4">
              {STAGES.map((s) => {
                const count = filtered.filter((l) => l.stage === s.key).length;
                const active = mobileStage === s.key;
                return (
                  <button
                    key={s.key}
                    onClick={() => setMobileStage(s.key)}
                    className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      active ? "text-white border-transparent" : "bg-white text-[#64748B] border-[#E2E8F0]"
                    }`}
                    style={active ? { backgroundColor: s.color } : undefined}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: active ? "#fff" : s.color }} />
                    {s.label}
                    <span className={active ? "text-white/80" : "text-[#94A3B8]"}>{count}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin">
              {loading ? (
                <div className="flex justify-center py-10">
                  <div className="w-8 h-8 border-4 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
                </div>
              ) : (
                <MobileStageView leads={filtered} stageKey={mobileStage} onSelect={selectLead} selected={selected} onStageChange={handleStageChange} />
              )}
            </div>
          </div>

          {/* Desktop inspector */}
          {selected && (
            <div className="hidden lg:block w-[340px] shrink-0">
              <LeadInspector lead={selected} onUpdate={handleUpdate} onAssign={handleAssign} onAddRep={isAdmin ? addRep : undefined} reps={reps} onDelete={handleDelete} canDelete={isAdmin} onFollowUpComplete={handleFollowUpComplete} />
            </div>
          )}
        </div>
        )}

        {/* Follow-ups view */}
        {view === "followups" && (
          <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pb-24 md:pb-6">
              <FollowUpsView leads={filtered} onSelect={openLead} />
            </div>
            {selected && (
              <div className="hidden lg:block w-[340px] shrink-0">
                <LeadInspector lead={selected} onUpdate={handleUpdate} onAssign={handleAssign} onAddRep={isAdmin ? addRep : undefined} reps={reps} onDelete={handleDelete} canDelete={isAdmin} onFollowUpComplete={handleFollowUpComplete} />
              </div>
            )}
          </div>
        )}

        {/* Leads view */}
        {view === "leads" && (
          <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
            <div className="flex-1 min-w-0 min-h-0 px-4 md:px-6 pb-24 md:pb-4 flex">
              {loading ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-[#E2E8F0] border-t-primary rounded-full animate-spin" />
                </div>
              ) : (
                <LeadsTable leads={filtered} onSelect={openLead} selected={selected} />
              )}
            </div>
            {selected && (
              <div className="hidden lg:block w-[340px] shrink-0">
                <LeadInspector lead={selected} onUpdate={handleUpdate} onAssign={handleAssign} onAddRep={isAdmin ? addRep : undefined} reps={reps} onDelete={handleDelete} canDelete={isAdmin} onFollowUpComplete={handleFollowUpComplete} />
              </div>
            )}
          </div>
        )}

        {/* Reports view */}
        {view === "reports" && (
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pt-4 pb-24 md:pb-6">
            <ReportsView leads={filtered} />
          </div>
        )}

        {/* Meetings view */}
        {view === "meetings" && (
          <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pb-24 md:pb-6 space-y-4">
              <MeetingsBoard leads={leads} onViewLead={openLead} />
              <div className="h-[600px] md:h-[640px] flex">
                <MeetingScheduler leads={leads} />
              </div>
            </div>
            {selected && (
              <div className="hidden lg:block w-[340px] shrink-0">
                <LeadInspector lead={selected} onUpdate={handleUpdate} onAssign={handleAssign} onAddRep={isAdmin ? addRep : undefined} reps={reps} onDelete={handleDelete} canDelete={isAdmin} onFollowUpComplete={handleFollowUpComplete} />
              </div>
            )}
          </div>
        )}

        {/* Settings view */}
        {view === "settings" && (
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pt-4 pb-24 md:pb-6">
            <SettingsView onManageTeam={() => setRepsOpen(true)} isAdmin={isAdmin} />
          </div>
        )}
        </motion.div>
      </div>

      {/* Mobile sticky FAB */}
      <button
        onClick={() => setNewOpen(true)}
        className="md:hidden fixed bottom-20 right-5 z-30 w-14 h-14 rounded-full bg-primary text-white shadow-lg shadow-primary/30 flex items-center justify-center active:scale-95 transition-transform"
        aria-label="New Lead"
      >
        <Plus size={26} />
      </button>

      {/* Mobile detail drawer */}
      <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
        <DrawerContent className="h-[94dvh] flex flex-col">
          <DrawerHeader className="px-4 pt-1 pb-1 shrink-0">
            <DrawerTitle className="sr-only">Lead Details</DrawerTitle>
          </DrawerHeader>
          <div className="flex-1 min-h-0 flex flex-col">
            <LeadInspector lead={selected} onUpdate={handleUpdate} onAssign={handleAssign} onAddRep={isAdmin ? addRep : undefined} reps={reps} onDelete={handleDelete} canDelete={isAdmin} onFollowUpComplete={handleFollowUpComplete} onClose={() => setMobileOpen(false)} />
          </div>
        </DrawerContent>
      </Drawer>

      <NewLeadDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={handleCreate}
        reps={reps}
        onAddRep={isAdmin ? addRep : undefined}
        leads={leads}
        onOpenExisting={openLead}
      />

      <ImportLeadsDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        leads={leads}
        onImported={loadLeads}
      />

      {isAdmin && (
        <RepsManager
          open={repsOpen}
          onClose={() => setRepsOpen(false)}
          reps={reps}
          onAddRep={addRep}
          onUpdateRep={updateRep}
          onDeleteRep={deleteRep}
        />
      )}

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      <MobileNav view={view} onNavigate={setView} followUpCount={dueFollowUps} isAdmin={isAdmin} />
    </div>
  );
}