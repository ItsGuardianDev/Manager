<?php

namespace Database\Seeders;

use App\Enums\InvoiceStatus;
use App\Models\Absence;
use App\Models\CollectiveLeave;
use App\Models\CostType;
use App\Models\Employee;
use App\Models\HourType;
use App\Models\Invoice;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\Note;
use App\Models\Organization;
use App\Models\Person;
use App\Models\Project;
use App\Models\ProjectService;
use App\Models\Purchase;
use App\Models\TimeEntry;
use App\Models\User;
use App\Models\UserGroup;
use App\Services\InvoiceBuilder;
use App\Services\LeaveService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Throwable;

/**
 * Fills every module with believable test data on top of DatabaseSeeder.
 * Safe to run again: each part is skipped when its data already exists.
 * Run with: php artisan db:seed --class=DemoDataSeeder
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(DatabaseSeeder::class);

        $admin = User::where('email', 'admin@example.com')->firstOrFail();
        auth()->login($admin);

        $this->seedUsers();
        $this->seedTimeline($admin);
        $this->seedServices();
        $this->seedHours();
        $this->seedPurchases();
        $this->seedLeave($admin);
        $this->seedAbsences();
        $this->seedInvoices();

        auth()->logout();
    }

    /**
     * One login per role, linked to an employee so each role can be tried out.
     */
    private function seedUsers(): void
    {
        $accounts = [['hr@example.com', 'Hanneke HR', 'HR'], ['teammanager@example.com', 'Tim Teammanager', 'Teammanager'], ['medewerker@example.com', 'Maud Medewerker', 'Medewerker']];
        $free = Employee::whereNull('user_id')->orderBy('id')->get();

        foreach ($accounts as $index => [$email, $name, $group]) {
            $user = User::firstOrCreate(['email' => $email], ['name' => $name, 'password' => 'password']);
            $user->update(['user_group_id' => UserGroup::where('name', $group)->value('id'), 'is_active' => true]);

            if (! Employee::where('user_id', $user->id)->exists() && ($employee = $free->get($index))) {
                $employee->update(['user_id' => $user->id, 'email' => $email]);
            }
        }
    }

    private function seedTimeline(User $admin): void
    {
        if (Note::where('type', '!=', 'event')->exists()) {
            return;
        }

        $notes = [
            ['meeting', 'Kennismakingsgesprek gehad. Interesse in een nieuw hoofdkantoor, budget rond € 2 miljoen.'],
            ['phone', 'Gebeld over de planning; de klant wil in het eerste kwartaal starten.'],
            ['email', 'Offerte verstuurd en besproken. Wacht op akkoord van de directie.'],
            ['note', 'Let op: facturen altijd t.a.v. de afdeling financiën sturen.'],
            ['meeting', 'Voortgangsoverleg: schetsontwerp goedgekeurd, definitief ontwerp kan starten.'],
        ];

        foreach (Organization::orderBy('id')->take(6)->get() as $index => $organization) {
            [$type, $body] = $notes[$index % count($notes)];
            $organization->notes()->create(['type' => $type, 'body' => $body, 'user_id' => $admin->id]);
        }

        foreach (Person::orderBy('id')->take(5)->get() as $index => $person) {
            [$type, $body] = $notes[($index + 2) % count($notes)];
            $person->notes()->create(['type' => $type, 'body' => $body, 'user_id' => $admin->id]);
        }

        foreach (Project::orderBy('id')->take(3)->get() as $index => $project) {
            $project->notes()->create(['type' => $index === 0 ? 'meeting' : 'note', 'body' => $index === 0 ? 'Kick-off met de klant: scope, planning en contactpersonen vastgelegd.' : 'Budget wordt maandelijks bewaakt; afwijkingen melden bij de projectleider.', 'user_id' => $admin->id]);
        }

        foreach (Employee::orderBy('id')->take(3)->get() as $employee) {
            $employee->notes()->create(['type' => 'note', 'body' => 'Functioneringsgesprek gepland voor het volgende kwartaal.', 'user_id' => $admin->id]);
        }
    }

    /**
     * A subscription and a not-yet-due fixed price, so every invoice line type has an example.
     */
    private function seedServices(): void
    {
        $project = Project::orderBy('id')->first();

        if (! $project || $project->services()->where('invoice_method', 'subscription')->exists()) {
            return;
        }

        $project->services()->create(['name' => 'Onderhoud en beheer', 'invoice_method' => 'subscription', 'billing_cycle' => 'monthly', 'price' => 450, 'vat_code' => 'vat_21', 'invoice_from' => now()->subMonths(2)->startOfMonth(), 'sort_order' => 10]);
        $project->services()->create(['name' => 'Oplevering', 'invoice_method' => 'fixed_price', 'price' => 12500, 'vat_code' => 'vat_21', 'invoice_from' => now()->addMonths(3), 'sort_order' => 11]);
    }

    /**
     * Four weeks of hours for everybody: older weeks approved, last week partly submitted, this week still concept.
     */
    private function seedHours(): void
    {
        if (TimeEntry::count() > 30) {
            return;
        }

        $services = ProjectService::with('project', 'hourLines')->whereHas('project', fn ($query) => $query->where('is_invoiceable', true))->whereIn('invoice_method', ['after_calculation', 'fixed_price'])->get();
        $hourTypes = HourType::orderBy('id')->get();
        $approver = User::where('email', 'admin@example.com')->first();

        if ($services->isEmpty()) {
            return;
        }

        foreach (Employee::employed()->orderBy('id')->get() as $employeeIndex => $employee) {
            for ($day = 27; $day >= 0; $day--) {
                $date = today()->subDays($day);

                if ($date->isWeekend() || $day === 0) {
                    continue;
                }

                $service = $services[($employeeIndex + $date->dayOfYear) % $services->count()];
                $type = $service->hourLines->first()?->hourType ?? $hourTypes[$employeeIndex % $hourTypes->count()];
                $weeksAgo = (int) floor($day / 7);
                $status = $weeksAgo >= 2 ? 'approved' : ($weeksAgo === 1 ? ($date->dayOfWeekIso % 2 === 0 ? 'approved' : 'submitted') : 'draft');

                TimeEntry::create([
                    'employee_id' => $employee->id, 'project_id' => $service->project_id, 'project_service_id' => $service->id, 'hour_type_id' => $type->id,
                    'date' => $date, 'hours' => $date->dayOfWeekIso === 5 ? 6 : 8, 'rate' => $type->default_rate ?? 100,
                    'note' => ['Uitwerken ontwerp', 'Overleg met opdrachtgever', 'Tekenwerk', 'Coördinatie en planning', 'Detaillering'][($employeeIndex + $day) % 5],
                    'status' => $status, 'submitted_at' => $status === 'draft' ? null : $date->copy()->addDay(),
                    'reviewed_by' => $status === 'approved' ? $approver->id : null, 'reviewed_at' => $status === 'approved' ? $date->copy()->addDays(2) : null,
                ]);
            }
        }
    }

    private function seedPurchases(): void
    {
        if (Purchase::count() > 0) {
            return;
        }

        $projects = Project::with('services')->orderBy('id')->get();
        $suppliers = Organization::whereIn('type', ['supplier', 'partner'])->get();
        $suppliers = $suppliers->isEmpty() ? Organization::orderBy('id')->take(3)->get() : $suppliers;
        $costTypes = CostType::orderBy('id')->get();

        $rows = [
            ['invoice', 'Constructieberekening', 'INK-2026-014', 'processed', 4200.00],
            ['invoice', 'Maquette 1:200', 'INK-2026-021', 'processed', 1850.00],
            ['expense', 'Reiskosten bouwplaats', null, 'processed', 86.40],
            ['invoice', 'Licentie rekensoftware', 'INK-2026-033', 'to_process', 960.00],
            ['expense', 'Printkosten tekeningen', null, 'to_process', 212.50],
        ];

        foreach ($rows as $index => [$type, $description, $source, $status, $amount]) {
            $project = $projects[$index % $projects->count()];
            $purchase = Purchase::create(['project_id' => $project->id, 'supplier_id' => $suppliers[$index % $suppliers->count()]->id, 'date' => today()->subDays(3 + $index * 4), 'description' => $description, 'source' => $source, 'type' => $type, 'status' => $status]);
            $purchase->lines()->create(['project_service_id' => $project->services->first()?->id, 'cost_type_id' => $costTypes[$index % $costTypes->count()]->id, 'description' => $description, 'quantity' => 1, 'unit_price' => $amount]);
        }
    }

    private function seedLeave(User $admin): void
    {
        if (LeaveRequest::count() > 3) {
            return;
        }

        $service = app(LeaveService::class);
        $vacation = LeaveType::where('name', 'Vakantie')->first();
        $employees = Employee::employed()->with('schedules')->orderBy('id')->take(8)->get();

        $plan = [[0, '+3 weeks', 4, 'approve'], [1, '+5 weeks', 5, 'approve'], [2, '+2 weeks', 2, 'pending'], [3, '+6 weeks', 3, 'pending'], [4, '+1 week', 1, 'reject'], [5, '-2 weeks', 3, 'approve']];

        foreach ($plan as [$index, $offset, $days, $outcome]) {
            try {
                $employee = $employees[$index] ?? null;

                if (! $employee || ! $vacation) {
                    continue;
                }

                $from = Carbon::parse($offset)->startOfWeek();
                $to = $from->copy()->addDays($days - 1);
                $hours = $employee->scheduledHours($from, $to) ?: $days * 8;

                if ($service->overlaps($employee, $from, $to)) {
                    continue;
                }

                $request = $service->request($employee, $vacation, $from, $to, $hours, ['Zomervakantie nagenoeg gepland', 'Lang weekend', 'Familiebezoek', 'Verhuizing', 'Wintersport', 'Vrij genomen'][$index]);

                match ($outcome) {
                    'approve' => $service->approve($request, $admin, 'Veel plezier!'),
                    'reject' => $service->reject($request, $admin, 'In deze week is te weinig bezetting.'),
                    default => null,
                };
            } catch (Throwable) {
                continue;
            }
        }

        if (! CollectiveLeave::exists() && ($type = LeaveType::where('name', 'Collectieve vrije dag')->first())) {
            try {
                $collective = CollectiveLeave::create(['name' => 'Kerstsluiting', 'leave_type_id' => $type->id, 'start_date' => Carbon::create(now()->year, 12, 28), 'end_date' => Carbon::create(now()->year, 12, 31), 'created_by' => $admin->id]);
                $service->createCollective($collective, Employee::employed()->get(), $admin);
            } catch (Throwable) {
                // collective leave is optional demo data
            }
        }
    }

    private function seedAbsences(): void
    {
        if (Absence::count() > 1) {
            return;
        }

        $employees = Employee::employed()->orderBy('id')->skip(5)->take(3)->get();

        $rows = [[0, now()->subWeeks(5), now()->subWeeks(4), 100, 'Verkoudheid'], [1, now()->subDays(4), null, 50, 'Gedeeltelijk hersteld, werkt halve dagen'], [2, now()->subMonths(3), now()->subMonths(3)->addDays(2), 100, 'Griep']];

        foreach ($rows as [$index, $start, $end, $percentage, $note]) {
            if ($employee = $employees[$index] ?? null) {
                Absence::create(['employee_id' => $employee->id, 'type' => 'sick', 'start_date' => $start, 'end_date' => $end, 'percentage' => $percentage, 'note' => $note]);
            }
        }
    }

    /**
     * Invoices in every state: paid, partly paid and overdue with a reminder, within term, concept, credit and a loose invoice.
     */
    private function seedInvoices(): void
    {
        if (Invoice::count() > 0) {
            return;
        }

        $builder = app(InvoiceBuilder::class);
        $projects = Project::where('is_invoiceable', true)->orderBy('id')->get();

        $draftFor = function (Project $project) use ($builder): ?Invoice {
            $keys = collect($builder->proposals($project))->where('ready', true)->pluck('key')->all();

            return $keys === [] ? null : $builder->createDraft($project, $keys);
        };

        $backdate = function (Invoice $invoice, int $daysAgo): void {
            $invoice->update(['invoice_date' => today()->subDays($daysAgo), 'due_date' => today()->subDays($daysAgo)->addDays(14), 'sent_at' => now()->subDays($daysAgo)]);
        };

        if ($invoice = $projects[0] ? $draftFor($projects[0]) : null) {
            $builder->send($invoice, 'email');
            $backdate($invoice, 50);
            $invoice->load('lines', 'payments');
            $builder->registerPayment($invoice, $invoice->total(), today()->subDays(30), 'Betaald via bank');
        }

        if ($invoice = isset($projects[1]) ? $draftFor($projects[1]) : null) {
            $builder->send($invoice, 'email');
            $backdate($invoice, 40);
            $invoice->load('lines', 'payments');
            $builder->registerPayment($invoice, round($invoice->total() * 0.4, 2), today()->subDays(12), 'Deelbetaling');
            $invoice->update(['reminders_sent' => 1]);
            $invoice->record('Herinnering 1 verstuurd');
        }

        if ($invoice = isset($projects[2]) ? $draftFor($projects[2]) : null) {
            $builder->send($invoice, 'print');
            $invoice->refresh()->load('lines');
            $builder->createCredit($invoice);
        }

        if (isset($projects[3])) {
            $draftFor($projects[3]);
        }

        $organization = Organization::where('type', 'customer')->orderBy('id')->first();

        if ($organization) {
            $loose = $builder->newInvoice($organization->id, null, 'Adviesdag stedenbouwkundige visie');
            $loose->lines()->create(['type' => 'custom', 'description' => 'Adviesdag', 'quantity' => 1, 'unit_price' => 1250, 'vat_rate' => 21, 'sort_order' => 1]);
            $loose->lines()->create(['type' => 'custom', 'description' => 'Reiskosten', 'quantity' => 1, 'unit_price' => 85, 'vat_rate' => 21, 'sort_order' => 2]);
            $loose->update(['notes' => 'Betaling binnen 14 dagen onder vermelding van het factuurnummer.']);
            $loose->record('Conceptfactuur aangemaakt');
            $builder->send($loose->load('lines'), 'print');
        }

        $this->command?->info('Facturen: '.Invoice::count().' ('.Invoice::where('status', InvoiceStatus::Draft)->count().' concept)');
    }
}
