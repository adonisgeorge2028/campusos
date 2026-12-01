"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import type { CalendarEvent } from "@/types";
import type { EventFormValues } from "@/lib/validation";
import { parseWithSchema, eventFormSchema } from "@/lib/validation";
import { todayISO } from "@/lib/utils";
import { useCampus } from "@/hooks/use-campus-store";
import { useToast } from "@/components/providers/toast-provider";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

function defaultValues(date: string): EventFormValues {
  return {
    title: "",
    type: "event",
    date,
    startTime: null,
    endTime: null,
    location: "",
    description: "",
    subjectId: null,
  };
}

export function EventFormModal({
  open,
  onClose,
  event = null,
  initialDate = null,
}: {
  open: boolean;
  onClose: () => void;
  event?: CalendarEvent | null;
  initialDate?: string | null;
}) {
  const { data, actions } = useCampus();
  const toast = useToast();
  const [values, setValues] = useState<EventFormValues>(() => defaultValues(initialDate ?? todayISO()));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (event) {
      setValues({
        title: event.title,
        type: event.type,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        location: event.location,
        description: event.description,
        subjectId: event.subjectId,
      });
    } else {
      setValues(defaultValues(initialDate ?? todayISO()));
    }
    setErrors({});
    setConfirmDelete(false);
  }, [open, event, initialDate]);

  const update = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const submit = (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    const result = parseWithSchema(eventFormSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    if (event) {
      actions.updateEvent(event.id, result.data);
      toast.success("Event updated", result.data.title);
    } else {
      actions.addEvent(result.data);
      toast.success("Event created", `${result.data.title} added to your calendar.`);
    }
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={event ? "Edit event" : "New event"}
        description="Classes, exams, study blocks, and everything else on your schedule."
        size="lg"
        footer={
          <>
            {event ? (
              <Button
                variant="ghost"
                className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            ) : null}
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="event-form">
              {event ? "Save changes" : "Create event"}
            </Button>
          </>
        }
      >
        <form id="event-form" onSubmit={submit} className="space-y-4">
          <Field label="Title" htmlFor="event-title" error={errors.title}>
            <Input
              id="event-title"
              value={values.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="e.g. CS 314 Midterm 2"
              invalid={!!errors.title}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="event-type">
              <Select
                id="event-type"
                value={values.type}
                onChange={(e) => update("type", e.target.value as EventFormValues["type"])}
              >
                <option value="class">Class</option>
                <option value="exam">Exam</option>
                <option value="deadline">Deadline</option>
                <option value="study">Study block</option>
                <option value="event">Event</option>
              </Select>
            </Field>
            <Field label="Date" htmlFor="event-date" error={errors.date}>
              <Input
                id="event-date"
                type="date"
                value={values.date}
                onChange={(e) => update("date", e.target.value)}
                invalid={!!errors.date}
              />
            </Field>
            <Field label="Start time" htmlFor="event-start" optional>
              <Input
                id="event-start"
                type="time"
                value={values.startTime ?? ""}
                onChange={(e) => update("startTime", e.target.value || null)}
              />
            </Field>
            <Field label="End time" htmlFor="event-end" error={errors.endTime} optional>
              <Input
                id="event-end"
                type="time"
                value={values.endTime ?? ""}
                onChange={(e) => update("endTime", e.target.value || null)}
                invalid={!!errors.endTime}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Location" htmlFor="event-location" optional>
              <Input
                id="event-location"
                value={values.location}
                onChange={(e) => update("location", e.target.value)}
                placeholder="Tech 2-350"
              />
            </Field>
            <Field label="Subject" htmlFor="event-subject" optional>
              <Select
                id="event-subject"
                value={values.subjectId ?? ""}
                onChange={(e) => update("subjectId", e.target.value || null)}
              >
                <option value="">No subject</option>
                {data?.subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code ? `${subject.code} — ${subject.name}` : subject.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Description" htmlFor="event-description" optional>
            <Textarea
              id="event-description"
              value={values.description}
              onChange={(e) => update("description", e.target.value)}
              rows={3}
              placeholder="What should you remember about this?"
            />
          </Field>
        </form>
      </Modal>

      {event ? (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            actions.deleteEvent(event.id);
            toast.success("Event deleted", event.title);
            setConfirmDelete(false);
            onClose();
          }}
          title="Delete this event?"
          description={`“${event.title}” will be removed from your calendar. This cannot be undone.`}
          confirmLabel="Delete event"
        />
      ) : null}
    </>
  );
}
