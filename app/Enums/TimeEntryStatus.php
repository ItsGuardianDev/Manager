<?php

namespace App\Enums;

enum TimeEntryStatus: string
{
    case Draft = 'draft';
    case Submitted = 'submitted';
    case Approved = 'approved';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Concept',
            self::Submitted => 'Ingediend',
            self::Approved => 'Goedgekeurd',
            self::Rejected => 'Afgekeurd',
        };
    }

    public function badge(): string
    {
        return match ($this) {
            self::Draft => 'bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200',
            self::Submitted => 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
            self::Approved => 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
            self::Rejected => 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
        };
    }

    /**
     * @return array<string, string>
     */
    public static function options(): array
    {
        return array_column(array_map(fn (self $case) => ['value' => $case->value, 'label' => $case->label()], self::cases()), 'label', 'value');
    }
}
