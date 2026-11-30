<?php

namespace App\Enums;

enum InvoiceStatus: string
{
    case Draft = 'draft';
    case Sent = 'sent';
    case Paid = 'paid';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Concept',
            self::Sent => 'Verzonden',
            self::Paid => 'Betaald',
        };
    }

    public function badge(): string
    {
        return match ($this) {
            self::Draft => 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
            self::Sent => 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
            self::Paid => 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
        };
    }
}
