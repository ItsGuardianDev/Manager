<?php

namespace App\Http\Controllers;

use App\Enums\InvoiceStatus;
use App\Enums\LeaveStatus;
use App\Enums\TimeEntryStatus;
use App\Models\Absence;
use App\Models\Employee;
use App\Models\EmploymentContract;
use App\Models\Invoice;
use App\Models\InvoiceEvent;
use App\Models\InvoicePayment;
use App\Models\LeaveLedgerEntry;
use App\Models\LeaveRequest;
use App\Models\Organization;
use App\Models\Project;
use App\Models\ProjectService;
use App\Models\Purchase;
use App\Models\Team;
use App\Models\TimeEntry;
use App\Models\WorkSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Lets the hands-on tutorial see what the visitor has actually built: the number of matching records per task.
 * The tutorial compares these with the numbers from when it started, so only new work counts.
 */
class TutorialController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $can = fn (string ...$permissions) => collect($permissions)->contains(fn (string $permission) => $user->can($permission));

        $hr = $user->can('create', Employee::class);
        $projects = $can('projects.edit');
        $invoices = $can('invoices.manage');

        $tasks = [
            'org_customer' => [true, fn () => Organization::where('type', 'customer')->count()],
            'person_contact' => [true, fn () => DB::table('organization_person')->count()],
            'invoice_contact' => [true, fn () => Organization::whereNotNull('invoice_contact_person_id')->count()],
            'org_supplier' => [true, fn () => Organization::where('type', 'supplier')->count()],
            'team' => [$hr, fn () => Team::count()],
            'self_employee' => [$hr, fn () => Employee::where('user_id', $user->id)->count()],
            'colleague' => [$hr, fn () => Employee::where(fn ($query) => $query->whereNull('user_id')->orWhere('user_id', '!=', $user->id))->count()],
            'contract' => [$hr, fn () => EmploymentContract::count()],
            'schedule' => [$hr, fn () => WorkSchedule::count()],
            'leave_balance' => [$can('leave.manage'), fn () => LeaveLedgerEntry::where('reason', 'allocation')->count()],
            'project' => [$projects, fn () => Project::count()],
            'service_hours' => [$projects, fn () => ProjectService::where('invoice_method', 'after_calculation')->has('hourLines')->count()],
            'service_fixed' => [$projects, fn () => ProjectService::where('invoice_method', 'fixed_price')->count()],
            'service_subscription' => [$projects, fn () => ProjectService::where('invoice_method', 'subscription')->where('auto_invoice', '!=', 'off')->count()],
            'hours_written' => [$can('hours.register', 'hours.manage'), fn () => TimeEntry::count()],
            'hours_submitted' => [$can('hours.register', 'hours.manage'), fn () => TimeEntry::whereIn('status', [TimeEntryStatus::Submitted->value, TimeEntryStatus::Approved->value])->count()],
            'hours_approved' => [$can('hours.approve', 'hours.manage'), fn () => TimeEntry::where('status', TimeEntryStatus::Approved->value)->count()],
            'purchase' => [$projects, fn () => Purchase::count()],
            'purchase_processed' => [$projects, fn () => Purchase::where('status', 'processed')->count()],
            'invoice_draft' => [$invoices, fn () => Invoice::count()],
            'invoice_sent' => [$invoices, fn () => Invoice::whereNotNull('number')->count()],
            'payment' => [$invoices, fn () => InvoicePayment::count()],
            'invoice_paid' => [$invoices, fn () => Invoice::where('status', InvoiceStatus::Paid->value)->count()],
            'subscription_run' => [$invoices, fn () => InvoiceEvent::where('description', 'like', 'Automatisch aangemaakt%')->count()],
            'credit' => [$invoices, fn () => Invoice::whereNotNull('credit_for_id')->count()],
            'leave_request' => [$can('leave.manage'), fn () => LeaveRequest::count()],
            'leave_approved' => [$can('leave.manage', 'leave.approve'), fn () => LeaveRequest::where('status', LeaveStatus::Approved->value)->count()],
            'absence' => [$can('absence.manage'), fn () => Absence::count()],
        ];

        $available = [];
        $counts = [];

        foreach ($tasks as $key => [$allowed, $count]) {
            if ($allowed) {
                $available[] = $key;
                $counts[$key] = $count();
            }
        }

        return response()->json(['available' => $available, 'counts' => $counts]);
    }
}
