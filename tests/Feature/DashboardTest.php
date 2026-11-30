<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Invoice;
use App\Models\Organization;
use App\Models\User;
use App\Models\UserGroup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    private function userIn(string $group): User
    {
        return User::factory()->create(['user_group_id' => UserGroup::where('name', $group)->value('id')]);
    }

    public function test_the_start_page_is_the_dashboard_and_shows_money_figures_to_an_administrator(): void
    {
        $organization = Organization::factory()->create(['type' => 'customer']);
        $invoice = Invoice::create(['organization_id' => $organization->id, 'status' => 'sent', 'number' => '20260001', 'invoice_date' => today()->subDays(40), 'due_date' => today()->subDays(10)]);
        $invoice->lines()->create(['type' => 'custom', 'description' => 'Werk', 'quantity' => 1, 'unit_price' => 1000, 'vat_rate' => 21]);

        $this->actingAs($this->userIn('Beheerder'))->get('/')->assertOk()->assertSee('Dashboard')->assertSee('Openstaand')->assertSee('Omzet per maand')->assertSee('Verlopen facturen')->assertSee('dagen te laat');
    }

    public function test_a_plain_employee_sees_no_invoice_figures(): void
    {
        $this->actingAs($this->userIn('Medewerker'))->get('/')->assertOk()->assertDontSee('Omzet per maand')->assertDontSee('Verlopen facturen');
    }

    public function test_login_lands_on_the_dashboard(): void
    {
        $user = User::factory()->create(['password' => 'secret-pass-123']);

        $this->post(route('login'), ['email' => $user->email, 'password' => 'secret-pass-123'])->assertRedirect(route('dashboard'));
    }

    public function test_the_upcoming_card_lists_anniversaries_and_ending_contracts(): void
    {
        $employee = Employee::factory()->create(['hired_at' => today()->subYears(3)->addDays(5)]);
        $employee->contracts()->create(['contract_type' => 'fixed', 'employment_type' => 'full_time', 'start_date' => today()->subYear(), 'end_date' => today()->addDays(20)]);

        $this->actingAs($this->userIn('Beheerder'))->get('/')->assertOk()->assertSee('Binnenkort')->assertSee($employee->full_name)->assertSee('3 jaar in dienst')->assertSee('Contract loopt af');
    }
}
