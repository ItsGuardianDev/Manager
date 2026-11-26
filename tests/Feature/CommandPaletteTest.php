<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\Organization;
use App\Models\Project;
use App\Models\User;
use App\Models\UserGroup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CommandPaletteTest extends TestCase
{
    use RefreshDatabase;

    private function userIn(string $group): User
    {
        return User::factory()->create(['user_group_id' => UserGroup::where('name', $group)->value('id')]);
    }

    public function test_search_finds_records_of_every_kind_the_user_may_see(): void
    {
        $organization = Organization::factory()->create(['name' => 'Bakkerij De Gouden Korst', 'type' => 'customer']);
        Project::factory()->create(['name' => 'Gouden website', 'organization_id' => $organization->id]);

        $response = $this->actingAs($this->userIn('Beheerder'))->getJson(route('search', ['q' => 'Gouden']))->assertOk();

        $labels = collect($response->json('groups'))->pluck('label')->all();
        $this->assertContains('Bedrijven', $labels);
        $this->assertContains('Projecten', $labels);
        $this->assertSame(route('organizations.show', $organization), collect($response->json('groups'))->firstWhere('label', 'Bedrijven')['items'][0]['url']);
    }

    public function test_search_needs_two_letters_and_a_login(): void
    {
        $this->getJson(route('search', ['q' => 'ab']))->assertUnauthorized();
        $this->actingAs($this->userIn('Beheerder'))->getJson(route('search', ['q' => 'a']))->assertOk()->assertExactJson(['groups' => []]);
    }

    public function test_search_hides_what_the_user_has_no_permission_for(): void
    {
        $organization = Organization::factory()->create(['name' => 'Gouden Korst', 'type' => 'customer']);
        Invoice::create(['organization_id' => $organization->id, 'status' => 'draft', 'subject' => 'Gouden factuur', 'invoice_date' => today(), 'due_date' => today()->addDays(14)]);

        $labels = fn (User $user) => collect($this->actingAs($user)->getJson(route('search', ['q' => 'Gouden']))->json('groups'))->pluck('label')->all();

        $this->assertContains('Facturen', $labels($this->userIn('Beheerder')));
        $this->assertNotContains('Facturen', $labels($this->userIn('Medewerker')));
    }

    public function test_the_palette_data_is_on_every_page_and_paying_in_full_celebrates(): void
    {
        $admin = $this->userIn('Beheerder');
        $this->actingAs($admin)->get(route('organizations.index'))->assertOk()->assertSee('palette-data', false)->assertSee('Nieuw bedrijf');

        $organization = Organization::factory()->create(['type' => 'customer']);
        $invoice = Invoice::create(['organization_id' => $organization->id, 'status' => 'sent', 'number' => '20260001', 'invoice_date' => today(), 'due_date' => today()->addDays(14)]);
        $invoice->lines()->create(['type' => 'custom', 'description' => 'Test', 'quantity' => 1, 'unit_price' => 100, 'vat_rate' => 0]);

        $this->post(route('invoices.payments.store', $invoice), ['amount' => 50, 'paid_on' => today()->format('Y-m-d')])->assertSessionMissing('celebrate')->assertSessionHas('status', 'Betaling geregistreerd.');
        $this->post(route('invoices.payments.store', $invoice), ['amount' => 50, 'paid_on' => today()->format('Y-m-d')])->assertSessionHas('celebrate', true);
    }
}
