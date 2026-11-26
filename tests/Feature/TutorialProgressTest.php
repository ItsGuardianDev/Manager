<?php

namespace Tests\Feature;

use App\Models\Organization;
use App\Models\User;
use App\Models\UserGroup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TutorialProgressTest extends TestCase
{
    use RefreshDatabase;

    public function test_progress_counts_what_the_visitor_has_built(): void
    {
        $admin = User::factory()->create(['user_group_id' => UserGroup::where('name', 'Beheerder')->value('id')]);

        $first = $this->actingAs($admin)->getJson(route('tutorial.progress'))->assertOk();
        $this->assertSame(0, $first->json('counts.org_customer'));
        $this->assertContains('invoice_draft', $first->json('available'));

        Organization::factory()->create(['type' => 'customer']);

        $this->getJson(route('tutorial.progress'))->assertJsonPath('counts.org_customer', 1)->assertJsonPath('counts.org_supplier', 0);
    }

    public function test_tasks_the_role_cannot_do_are_not_offered(): void
    {
        $employee = User::factory()->create(['user_group_id' => UserGroup::where('name', 'Medewerker')->value('id')]);

        $available = $this->actingAs($employee)->getJson(route('tutorial.progress'))->assertOk()->json('available');

        $this->assertContains('org_customer', $available);
        $this->assertNotContains('invoice_draft', $available);
        $this->assertNotContains('contract', $available);
    }

    public function test_the_tutorial_needs_a_login(): void
    {
        $this->getJson(route('tutorial.progress'))->assertUnauthorized();
    }
}
