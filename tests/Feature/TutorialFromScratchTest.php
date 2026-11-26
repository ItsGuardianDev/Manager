<?php

namespace Tests\Feature;

use App\Enums\InvoiceStatus;
use App\Models\CostType;
use App\Models\Employee;
use App\Models\HourType;
use App\Models\Invoice;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\Organization;
use App\Models\Project;
use App\Models\Purchase;
use App\Models\TimeEntry;
use App\Models\User;
use App\Models\UserGroup;
use App\Services\InvoiceBuilder;
use Database\Seeders\LookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Walks through the tutorial from the handbook on an empty database: only the admin account and the lookup data exist.
 */
class TutorialFromScratchTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_whole_tutorial_works_from_an_empty_database(): void
    {
        $this->seed(LookupSeeder::class);
        $admin = User::create(['name' => 'Admin', 'email' => 'admin@example.com', 'password' => 'password', 'user_group_id' => UserGroup::where('name', 'Beheerder')->value('id')]);
        $this->actingAs($admin);

        $this->post(route('organizations.store'), ['type' => 'customer', 'name' => 'Bakkerij De Gouden Korst', 'email' => 'bakker@example.com', 'payment_term_days' => 14])->assertSessionHasNoErrors();
        $organization = Organization::firstOrFail();

        $this->post(route('employees.store'), [
            'first_name' => 'Admin', 'last_name' => 'Beheerder', 'email' => 'admin@example.com', 'invite' => 1, 'user_group_id' => $admin->user_group_id,
        ])->assertSessionHasNoErrors();
        $employee = Employee::firstOrFail();
        $this->assertSame($admin->id, $employee->user_id);

        $this->post(route('employees.store'), ['first_name' => 'Sanne', 'last_name' => 'de Vries', 'email' => 'sanne@example.com'])->assertSessionHasNoErrors();
        $colleague = Employee::where('email', 'sanne@example.com')->firstOrFail();
        $this->post(route('employees.contracts.store', $colleague), ['contract_type' => 'indefinite', 'employment_type' => 'full_time', 'start_date' => today()->subYear()->format('Y-m-d'), 'hours_per_week' => 40, 'gross_monthly_salary' => 3500])->assertSessionHasNoErrors();
        $this->post(route('employees.schedules.store', $colleague), ['effective_from' => today()->subYear()->format('Y-m-d'), 'cost_rate' => 60, 'sales_rate' => 110,
            'days' => ['odd' => collect(range(1, 5))->mapWithKeys(fn ($day) => [$day => ['start' => '09:00', 'end' => '17:30', 'break' => 30]])->all()]])->assertSessionHasNoErrors();
        $this->post(route('employees.balance.store', $colleague), ['action' => 'allocation', 'kind' => 'vacation', 'hours' => 200, 'entry_date' => today()->format('Y-m-d'), 'description' => 'Verlof dit jaar'])->assertSessionHasNoErrors();
        $this->post(route('employees.leave.store', $colleague), ['leave_type_id' => LeaveType::where('name', 'Vakantie')->value('id'), 'start_date' => today()->addWeek()->startOfWeek()->format('Y-m-d'), 'end_date' => today()->addWeek()->startOfWeek()->format('Y-m-d')])->assertSessionHasNoErrors();
        $leave = LeaveRequest::firstOrFail();
        $this->patch(route('leave-requests.decide', $leave), ['decision' => 'approve'])->assertSessionHasNoErrors()->assertStatus(302);
        $this->assertSame('approved', $leave->refresh()->status->value ?? $leave->status);
        $this->post(route('absences.store'), ['employee_id' => $colleague->id, 'type' => 'sick', 'start_date' => today()->format('Y-m-d'), 'percentage' => 100])->assertSessionHasNoErrors();

        $this->post(route('projects.store'), ['name' => 'Nieuwe website', 'organization_id' => $organization->id, 'is_invoiceable' => 1])->assertSessionHasNoErrors();
        $project = Project::firstOrFail();

        $this->post(route('projects.services.store', $project), ['name' => 'Ontwerp', 'invoice_method' => 'after_calculation', 'allow_hours' => 1, 'allow_costs' => 1, 'hour_lines' => [['hour_type_id' => HourType::where('name', 'Architect')->value('id'), 'hours' => 10, 'rate' => 90]]])->assertSessionHasNoErrors();
        $this->post(route('projects.services.store', $project), ['name' => 'Logo', 'invoice_method' => 'fixed_price', 'price' => 750])->assertSessionHasNoErrors();
        $this->post(route('projects.services.store', $project), ['name' => 'Onderhoud', 'invoice_method' => 'subscription', 'billing_cycle' => 'monthly', 'price' => 50, 'auto_invoice' => 'draft', 'invoice_from' => today()->format('Y-m-d')])->assertSessionHasNoErrors();
        $design = $project->services()->where('name', 'Ontwerp')->firstOrFail();

        $this->post(route('hours.week.save'), ['date' => today()->format('Y-m-d'), 'rows' => [[
            'project_id' => $project->id, 'project_service_id' => $design->id, 'hour_type_id' => HourType::where('name', 'Architect')->value('id'), 'hours' => [today()->format('Y-m-d') => 6],
        ]]])->assertSessionHasNoErrors();
        $this->assertSame(6.0, (float) TimeEntry::sum('hours'));

        $this->post(route('hours.bulk'), ['ids' => TimeEntry::pluck('id')->all(), 'action' => 'submit'])->assertSessionHasNoErrors();
        $this->post(route('hours.bulk'), ['ids' => TimeEntry::pluck('id')->all(), 'action' => 'approve'])->assertSessionHasNoErrors();
        $this->assertSame('approved', TimeEntry::firstOrFail()->status->value);

        $supplier = Organization::factory()->create(['type' => 'supplier', 'name' => 'Houthandel Van Dijk']);
        $this->post(route('purchases.store'), ['project_id' => $project->id, 'supplier_id' => $supplier->id, 'date' => today()->format('Y-m-d'), 'type' => 'invoice', 'description' => 'Houten maquette', 'source' => 'F-1001',
            'lines' => [['project_service_id' => $design->id, 'cost_type_id' => CostType::where('name', 'Materiaal')->value('id'), 'quantity' => 1, 'unit_price' => 120]]])->assertSessionHasNoErrors();
        $this->patch(route('purchases.process', Purchase::firstOrFail()))->assertSessionHasNoErrors();

        $this->post(route('invoices.from-proposal', $project), ['keys' => collect(app(InvoiceBuilder::class)->proposals($project))->where('ready', true)->pluck('key')->all()])->assertSessionHasNoErrors();
        $invoice = Invoice::firstOrFail();
        $this->assertCount(3, $invoice->lines);

        $this->post(route('invoices.send', $invoice), ['method' => 'email'])->assertSessionHasNoErrors();
        $this->assertSame(InvoiceStatus::Sent, $invoice->refresh()->status);

        $total = $invoice->load('lines')->total();
        $this->post(route('invoices.payments.store', $invoice), ['amount' => $total, 'paid_on' => today()->format('Y-m-d')])->assertSessionHasNoErrors();
        $this->assertSame(InvoiceStatus::Paid, $invoice->refresh()->status);

        $project->services()->create(['name' => 'Hosting', 'invoice_method' => 'subscription', 'billing_cycle' => 'monthly', 'price' => 25, 'auto_invoice' => 'draft', 'invoice_from' => today()->subMonth()->startOfMonth(), 'sort_order' => 9]);
        $this->post(route('invoices.run-subscriptions'))->assertSessionHas('status', '1 abonnementsfactuur/facturen aangemaakt, waarvan 0 verstuurd.');
        $this->post(route('invoices.run-subscriptions'))->assertSessionHas('status', '1 abonnementsfactuur/facturen aangemaakt, waarvan 0 verstuurd.');
        $this->post(route('invoices.run-subscriptions'))->assertSessionHas('status', 'Er zijn geen abonnementen die nu gefactureerd moeten worden.');

        $credit = $this->post(route('invoices.credit', $invoice));
        $credit->assertSessionHasNoErrors();
        $this->assertSame(-1621.4, Invoice::whereNotNull('credit_for_id')->firstOrFail()->load('lines')->total());
    }
}
