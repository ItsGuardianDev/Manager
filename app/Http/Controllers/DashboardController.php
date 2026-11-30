<?php

namespace App\Http\Controllers;

use App\Enums\InvoiceStatus;
use App\Enums\LeaveStatus;
use App\Enums\Permission;
use App\Enums\ProjectStatus;
use App\Enums\TimeEntryStatus;
use App\Models\Absence;
use App\Models\Employee;
use App\Models\EmploymentContract;
use App\Models\Invoice;
use App\Models\LeaveRequest;
use App\Models\Project;
use App\Models\TimeEntry;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\View\View;

/**
 * The start page: the numbers and lists that matter today, limited to what the user may see.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): View
    {
        $user = $request->user();
        $data = ['user' => $user];

        if ($user->can('invoices.view')) {
            $data += $this->invoiceFigures();
        }

        if ($user->can('projects.view')) {
            $projects = Project::with(['organization', ...Project::BUDGET_RELATIONS])->where('status', ProjectStatus::Active)->get();
            $data['activeProjects'] = $projects->count();
            $data['overBudget'] = $projects->filter(fn (Project $project) => $project->isOverBudget())->sortByDesc(fn (Project $project) => $project->consumption())->take(5)->values();
        }

        if ($user->employee) {
            $week = [today()->startOfWeek(), today()->endOfWeek()];
            $data['weekHours'] = (float) TimeEntry::where('employee_id', $user->employee->id)->whereBetween('date', $week)->sum('hours');
            $data['weekTarget'] = $user->employee->scheduledHours($week[0], $week[1]);
        }

        if ($user->can('hours.approve') || $user->can('hours.manage')) {
            $data['toApprove'] = TimeEntry::visibleTo($user)->where('status', TimeEntryStatus::Submitted->value)->count();
        }

        if ($user->can('leave.approve') || $user->can('leave.manage')) {
            $data['pendingLeave'] = LeaveRequest::where('status', LeaveStatus::Pending->value)->count();
        }

        if ($user->can('viewAny', Employee::class)) {
            $data['away'] = $this->awayToday();
            $data['upcoming'] = $this->upcoming($user);
        }

        return view('dashboard', $data);
    }

    /**
     * @return array<string, mixed>
     */
    private function invoiceFigures(): array
    {
        $open = Invoice::with(['organization', 'lines', 'payments'])->where('status', InvoiceStatus::Sent)->get();
        $overdue = $open->filter(fn (Invoice $invoice) => $invoice->isOverdue());

        $months = collect(range(11, 0))->map(fn (int $back) => today()->startOfMonth()->subMonths($back));
        $sent = Invoice::with('lines')->where('status', '!=', InvoiceStatus::Draft)->where('invoice_date', '>=', $months->first())->get()
            ->groupBy(fn (Invoice $invoice) => $invoice->invoice_date->format('Y-m'));

        $revenue = $months->map(fn (Carbon $month) => [
            'label' => $month->locale('nl')->isoFormat('MMM'),
            'title' => $month->locale('nl')->isoFormat('MMMM YYYY'),
            'value' => round(($sent[$month->format('Y-m')] ?? collect())->sum(fn (Invoice $invoice) => $invoice->subtotal()), 2),
        ])->all();

        return [
            'outstanding' => round($open->sum(fn (Invoice $invoice) => $invoice->outstanding()), 2),
            'overdueTotal' => round($overdue->sum(fn (Invoice $invoice) => $invoice->outstanding()), 2),
            'overdueInvoices' => $overdue->sortByDesc(fn (Invoice $invoice) => $invoice->daysOverdue())->take(5)->values(),
            'revenue' => $revenue,
            'revenueThisMonth' => end($revenue)['value'],
            'drafts' => Invoice::where('status', InvoiceStatus::Draft)->count(),
            'recentInvoices' => Invoice::with(['organization', 'lines', 'payments'])->where('status', '!=', InvoiceStatus::Draft)->latest('invoice_date')->latest('id')->limit(5)->get(),
        ];
    }

    /**
     * What is coming up in the next weeks: work anniversaries, contracts that end and, for those who may see them, birthdays.
     *
     * @return array<int, array{date: Carbon, kind: string, title: string, subtitle: string}>
     */
    private function upcoming(User $user): array
    {
        $items = collect();
        $employees = Employee::employed()->get();

        $nextOccurrence = fn (Carbon $date) => $date->copy()->year(today()->year)->lt(today()) ? $date->copy()->year(today()->year + 1) : $date->copy()->year(today()->year);

        foreach ($employees as $employee) {
            if ($employee->hired_at && $employee->hired_at->lt(today()->startOfYear())) {
                $next = $nextOccurrence($employee->hired_at);

                if ($next->lte(today()->addDays(30))) {
                    $years = $next->year - $employee->hired_at->year;
                    $items->push(['date' => $next, 'kind' => 'anniversary', 'title' => $employee->full_name, 'subtitle' => $years.' jaar in dienst']);
                }
            }

            if ($user->hasPermission(Permission::EmployeesViewPrivate) && $employee->date_of_birth) {
                $next = $nextOccurrence($employee->date_of_birth);

                if ($next->lte(today()->addDays(30))) {
                    $items->push(['date' => $next, 'kind' => 'birthday', 'title' => $employee->full_name, 'subtitle' => 'Verjaardag, '.($next->year - $employee->date_of_birth->year).' jaar']);
                }
            }
        }

        if ($user->hasPermission(Permission::ContractsView)) {
            EmploymentContract::with('employee')->whereBetween('end_date', [today(), today()->addDays(60)])->get()
                ->each(fn (EmploymentContract $contract) => $items->push(['date' => $contract->end_date, 'kind' => 'contract', 'title' => $contract->employee->full_name, 'subtitle' => 'Contract loopt af']));
        }

        return $items->sortBy('date')->take(8)->values()->all();
    }

    /**
     * @return array<int, array{name: string, reason: string}>
     */
    private function awayToday(): array
    {
        $leave = LeaveRequest::with(['employee', 'leaveType'])->where('status', LeaveStatus::Approved->value)
            ->whereDate('start_date', '<=', today())->whereDate('end_date', '>=', today())->get()
            ->map(fn (LeaveRequest $request) => ['name' => $request->employee->full_name, 'reason' => $request->leaveType?->name ?? 'Verlof']);

        $sick = Absence::with('employee')->whereDate('start_date', '<=', today())->where(fn ($query) => $query->whereNull('end_date')->orWhereDate('end_date', '>=', today()))->get()
            ->map(fn (Absence $absence) => ['name' => $absence->employee->full_name, 'reason' => 'Ziek']);

        return $leave->concat($sick)->values()->all();
    }
}
