<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\Organization;
use App\Models\Project;
use App\Models\TimeEntry;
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

    public function test_the_week_sheet_has_the_elements_the_hours_task_points_at(): void
    {
        $user = User::factory()->create(['user_group_id' => UserGroup::where('name', 'Beheerder')->value('id')]);
        Employee::factory()->create(['user_id' => $user->id]);
        $project = Project::factory()->create(['organization_id' => Organization::factory()->create()->id]);
        $project->services()->create(['name' => 'Ontwerp', 'invoice_method' => 'after_calculation', 'allow_hours' => true, 'sort_order' => 1]);

        $this->actingAs($user->refresh())->get(route('hours.week'))->assertOk()
            ->assertSee('data-week-add', false)
            ->assertSee('data-service-scope', false)
            ->assertSee('data-project-select', false)
            ->assertSee('data-service-select', false)
            ->assertSee('[hour_type_id]', false)
            ->assertSee('id="week-form"', false)
            ->assertSee('data-cell="'.today()->format('Y-m-d').'"', false);
    }

    public function test_the_approvals_page_has_the_row_checkbox_and_the_approve_button_the_task_points_at(): void
    {
        $user = User::factory()->create(['user_group_id' => UserGroup::where('name', 'Beheerder')->value('id')]);
        $employee = Employee::factory()->create(['user_id' => $user->id]);
        $project = Project::factory()->create(['organization_id' => Organization::factory()->create()->id]);
        $service = $project->services()->create(['name' => 'Ontwerp', 'invoice_method' => 'after_calculation', 'allow_hours' => true, 'sort_order' => 1]);
        TimeEntry::create(['employee_id' => $employee->id, 'project_id' => $project->id, 'project_service_id' => $service->id, 'date' => today(), 'hours' => 4, 'rate' => 100, 'status' => 'submitted']);

        $this->actingAs($user->refresh())->get(route('hours.approvals'))->assertOk()
            ->assertSee('data-row-check', false)
            ->assertSee('name="action" value="approve"', false);
    }
}
