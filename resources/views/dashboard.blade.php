@extends('layouts.app')
@section('title', 'Dashboard')
@section('content')
@php
    $money = fn ($value) => \Illuminate\Support\Number::currency($value, 'EUR', 'nl');
    $hour = (int) now()->format('G');
    $greeting = $hour < 6 ? 'Goedenacht' : ($hour < 12 ? 'Goedemorgen' : ($hour < 18 ? 'Goedemiddag' : 'Goedenavond'));
    $firstName = \Illuminate\Support\Str::of($user->name)->before(' ');
    $max = isset($revenue) ? max(1, collect($revenue)->max('value')) : 1;
@endphp
<div class="flex flex-col gap-5 p-4 sm:p-6 lg:h-full lg:overflow-y-auto">
    <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
            <p class="text-sm text-slate-500">{{ now()->locale('nl')->isoFormat('dddd D MMMM YYYY') }}</p>
            <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{{ $greeting }}, {{ $firstName }}.</h1>
        </div>
        <div class="flex flex-wrap gap-2 text-sm">
            <a href="{{ route('organizations.create') }}" class="rounded-full bg-white px-4 py-2 font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-200 hover:bg-slate-50">+ Bedrijf</a>
            @if ($user->can('hours.register') || $user->can('hours.manage'))<a href="{{ route('hours.week') }}" class="rounded-full bg-white px-4 py-2 font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-200 hover:bg-slate-50">Uren schrijven</a>@endif
            @can('invoices.manage')<a href="{{ route('invoices.create') }}" class="rounded-full bg-brand-700 px-4 py-2 font-semibold text-white shadow-sm hover:bg-brand-800">+ Factuur</a>@endcan
        </div>
    </div>

    @php
        $tiles = [];
        if (isset($outstanding)) {
            $tiles[] = ['label' => 'Openstaand', 'value' => $outstanding, 'money' => true, 'note' => 'Verstuurde facturen die nog niet betaald zijn', 'tone' => 'brand', 'url' => route('invoices.index', ['tab' => 'outstanding'])];
            $tiles[] = ['label' => 'Te laat', 'value' => $overdueTotal, 'money' => true, 'note' => $overdueInvoices->count() > 0 ? $overdueInvoices->count().' factuur'.($overdueInvoices->count() === 1 ? '' : 'en').' voorbij de vervaldatum' : 'Alles op tijd', 'tone' => $overdueTotal > 0 ? 'rose' : 'emerald', 'url' => route('invoices.index', ['tab' => 'outstanding'])];
            $tiles[] = ['label' => 'Omzet deze maand', 'value' => $revenueThisMonth, 'money' => true, 'note' => $drafts.' conceptfactu'.($drafts === 1 ? 'ur' : 'ren').' wachten op verzending', 'tone' => 'brand', 'url' => route('invoices.report')];
        }
        if (isset($weekHours)) {
            $tiles[] = ['label' => 'Mijn uren deze week', 'value' => $weekHours, 'money' => false, 'note' => isset($weekTarget) && $weekTarget > 0 ? 'van '.number_format($weekTarget, 1, ',', '.').' uur volgens je rooster' : 'Nog geen rooster', 'tone' => 'brand', 'url' => route('hours.week'), 'progress' => isset($weekTarget) && $weekTarget > 0 ? (int) round($weekHours / $weekTarget * 100) : null];
        }
        if (isset($toApprove)) {
            $tiles[] = ['label' => 'Uren goed te keuren', 'value' => $toApprove, 'money' => false, 'integer' => true, 'note' => $toApprove > 0 ? 'Ingediende uren wachten op jou' : 'Niets te beoordelen', 'tone' => $toApprove > 0 ? 'amber' : 'emerald', 'url' => route('hours.approvals')];
        }
        if (isset($pendingLeave)) {
            $tiles[] = ['label' => 'Verlofaanvragen', 'value' => $pendingLeave, 'money' => false, 'integer' => true, 'note' => $pendingLeave > 0 ? 'Wachten op een besluit' : 'Alles afgehandeld', 'tone' => $pendingLeave > 0 ? 'amber' : 'emerald', 'url' => route('leave-requests.index')];
        }
        if (isset($activeProjects)) {
            $tiles[] = ['label' => 'Actieve projecten', 'value' => $activeProjects, 'money' => false, 'integer' => true, 'note' => isset($overBudget) && $overBudget->count() > 0 ? $overBudget->count().' boven budget' : 'Geen overschrijdingen', 'tone' => isset($overBudget) && $overBudget->count() > 0 ? 'rose' : 'brand', 'url' => route('projects.index')];
        }
        $tones = ['brand' => 'bg-brand-500', 'rose' => 'bg-rose-500', 'emerald' => 'bg-emerald-500', 'amber' => 'bg-amber-500'];
    @endphp

    @if (count($tiles) > 0)
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            @foreach ($tiles as $tile)
                <a href="{{ $tile['url'] }}" class="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md">
                    <span class="absolute right-4 top-4 size-2.5 rounded-full {{ $tones[$tile['tone']] }} ring-4 ring-white"></span>
                    <p class="text-xs font-medium text-slate-500">{{ $tile['label'] }}</p>
                    <p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums" @if ($tile['money']) data-countup="{{ $tile['value'] }}" @endif>@if ($tile['money']){{ $money($tile['value']) }}@elseif (! empty($tile['integer'])){{ $tile['value'] }}@else{{ number_format($tile['value'], 1, ',', '.') }} u @endif</p>
                    @if (isset($tile['progress']) && $tile['progress'] !== null)<x-progress :value="$tile['progress']" :label="false" class="mt-2" />@endif
                    <p class="mt-1.5 text-xs text-slate-500">{{ $tile['note'] }}</p>
                </a>
            @endforeach
        </div>
    @endif

    <div class="grid gap-5 xl:grid-cols-3">
        @if (isset($revenue))
            <x-card title="Omzet per maand" class="xl:col-span-2">
                <x-slot:actions><a href="{{ route('invoices.report') }}" class="text-xs font-medium text-brand-700 hover:underline">Rapport</a></x-slot:actions>
                <p class="mb-4 text-xs text-slate-500">Excl. btw, op factuurdatum, zonder conceptfacturen.</p>
                <div class="flex h-56 items-end gap-2 sm:gap-3" role="img" aria-label="Omzet per maand over de laatste twaalf maanden">
                    @foreach ($revenue as $month)
                        <div class="group relative flex h-full min-w-0 flex-1 flex-col justify-end" title="{{ $month['title'] }}: {{ $money($month['value']) }}">
                            <div class="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] text-white opacity-0 shadow-lg transition group-hover:opacity-100">{{ $money($month['value']) }}</div>
                            <div class="origin-bottom animate-[grow-y_.8s_cubic-bezier(.2,.8,.2,1)_both] rounded-t-lg {{ $loop->last ? 'bg-brand-600' : 'bg-brand-200 group-hover:bg-brand-400' }} transition-colors" style="height: {{ $month['value'] > 0 ? max(3, $month['value'] / $max * 100) : 1 }}%; animation-delay: {{ $loop->index * 40 }}ms"></div>
                            <span class="mt-2 text-center text-[11px] text-slate-500 {{ $loop->last ? 'font-semibold text-ink' : '' }}">{{ $month['label'] }}</span>
                        </div>
                    @endforeach
                </div>
            </x-card>
        @endif

        <div class="flex flex-col gap-5">
            @if (isset($away))
                <x-card title="Vandaag afwezig">
                    @forelse ($away as $person)
                        <div class="flex items-center gap-3 py-1.5 text-sm">
                            <x-avatar :name="$person['name']" size="size-8" />
                            <span class="min-w-0 flex-1 truncate font-medium">{{ $person['name'] }}</span>
                            <span class="rounded-full px-2 py-0.5 text-xs {{ $person['reason'] === 'Ziek' ? 'bg-rose-50 text-rose-700' : 'bg-sky-50 text-sky-700' }}">{{ $person['reason'] }}</span>
                        </div>
                    @empty
                        <p class="text-sm text-slate-500">Iedereen is aanwezig.</p>
                    @endforelse
                </x-card>
            @endif

            @if (isset($upcoming))
                <x-card title="Binnenkort">
                    @forelse ($upcoming as $item)
                        <div class="flex items-center gap-3 py-1.5 text-sm">
                            <span class="grid size-8 shrink-0 place-items-center rounded-full text-base {{ $item['kind'] === 'contract' ? 'bg-amber-50' : 'bg-brand-50' }}" aria-hidden="true">{{ ['birthday' => "\u{1F382}", 'anniversary' => "\u{1F3C6}", 'contract' => "\u{1F4C4}"][$item['kind']] }}</span>
                            <span class="min-w-0 flex-1"><span class="block truncate font-medium">{{ $item['title'] }}</span><span class="text-xs text-slate-500">{{ $item['subtitle'] }}</span></span>
                            <span class="shrink-0 text-xs text-slate-500">{{ $item['date']->isToday() ? 'Vandaag' : $item['date']->locale('nl')->isoFormat('D MMM') }}</span>
                        </div>
                    @empty
                        <p class="text-sm text-slate-500">De komende weken staat er niets bijzonders gepland.</p>
                    @endforelse
                </x-card>
            @endif

            @if (isset($overBudget))
                <x-card title="Projecten boven budget">
                    @forelse ($overBudget as $project)
                        <a href="{{ route('projects.show', $project) }}" class="block rounded-lg py-1.5 text-sm hover:bg-slate-50">
                            <span class="flex items-center justify-between gap-3"><span class="truncate font-medium">{{ $project->name }}</span><span class="shrink-0 text-xs text-rose-600">{{ $project->consumption() }}%</span></span>
                            <x-progress :value="$project->consumption()" :label="false" class="mt-1" />
                        </a>
                    @empty
                        <p class="text-sm text-slate-500">Alle projecten zitten binnen budget.</p>
                    @endforelse
                </x-card>
            @endif
        </div>
    </div>

    @if (isset($recentInvoices))
        <div class="grid gap-5 xl:grid-cols-2">
            <x-card title="Verlopen facturen">
                <x-slot:actions><a href="{{ route('invoices.index', ['tab' => 'outstanding']) }}" class="text-xs font-medium text-brand-700 hover:underline">Alle openstaande</a></x-slot:actions>
                @forelse ($overdueInvoices as $invoice)
                    <a href="{{ route('invoices.show', $invoice) }}" class="flex items-center justify-between gap-3 rounded-lg py-2 text-sm hover:bg-slate-50">
                        <span class="min-w-0"><span class="block truncate font-medium">{{ $invoice->organization->name }}</span><span class="text-xs text-slate-500">{{ $invoice->label() }} · {{ $invoice->daysOverdue() }} dagen te laat</span></span>
                        <span class="shrink-0 font-semibold text-rose-600 tabular-nums">{{ $money($invoice->outstanding()) }}</span>
                    </a>
                @empty
                    <p class="text-sm text-slate-500">Geen facturen te laat. Mooi zo!</p>
                @endforelse
            </x-card>
            <x-card title="Recente facturen">
                <x-slot:actions><a href="{{ route('invoices.index', ['tab' => 'all']) }}" class="text-xs font-medium text-brand-700 hover:underline">Alle facturen</a></x-slot:actions>
                @forelse ($recentInvoices as $invoice)
                    <a href="{{ route('invoices.show', $invoice) }}" class="flex items-center justify-between gap-3 rounded-lg py-2 text-sm hover:bg-slate-50">
                        <span class="min-w-0"><span class="block truncate font-medium">{{ $invoice->organization->name }}</span><span class="text-xs text-slate-500">{{ $invoice->label() }} · {{ $invoice->invoice_date->format('d-m-Y') }}</span></span>
                        <span class="flex shrink-0 items-center gap-2"><span class="rounded-full px-2 py-0.5 text-xs font-medium {{ $invoice->status->badge() }}">{{ $invoice->status->label() }}</span><span class="font-semibold tabular-nums">{{ $money($invoice->total()) }}</span></span>
                    </a>
                @empty
                    <p class="text-sm text-slate-500">Er is nog niets verstuurd.</p>
                @endforelse
            </x-card>
        </div>
    @endif

    @if (count($tiles) === 0)
        <x-card><p class="text-sm text-slate-600">Welkom! Gebruik het menu links om te beginnen. Met Cmd+K zoek je razendsnel naar alles.</p></x-card>
    @endif
</div>
@endsection
