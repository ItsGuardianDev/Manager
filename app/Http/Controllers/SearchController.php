<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Invoice;
use App\Models\Organization;
use App\Models\Person;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Feeds the command palette: a few matches per kind of record, limited to what the user may see.
 */
class SearchController extends Controller
{
    private const LIMIT = 5;

    public function __invoke(Request $request): JsonResponse
    {
        $term = trim((string) $request->query('q'));

        if (mb_strlen($term) < 2) {
            return response()->json(['groups' => []]);
        }

        $user = $request->user();
        $groups = [];

        $groups[] = ['label' => 'Bedrijven', 'items' => Organization::filter(['q' => $term])->orderBy('name')->limit(self::LIMIT)->get()
            ->map(fn (Organization $organization) => ['title' => $organization->name, 'subtitle' => $organization->type->label(), 'url' => route('organizations.show', $organization)])->all()];

        $groups[] = ['label' => 'Personen', 'items' => Person::filter(['q' => $term])->orderBy('last_name')->limit(self::LIMIT)->get()
            ->map(fn (Person $person) => ['title' => $person->full_name, 'subtitle' => $person->email, 'url' => route('people.show', $person)])->all()];

        if ($user->can('projects.view')) {
            $groups[] = ['label' => 'Projecten', 'items' => Project::with('organization')->filter(['q' => $term])->orderBy('name')->limit(self::LIMIT)->get()
                ->map(fn (Project $project) => ['title' => $project->name, 'subtitle' => trim($project->number.' · '.($project->organization?->name ?? 'Intern'), ' ·'), 'url' => route('projects.show', $project)])->all()];
        }

        if ($user->can('invoices.view')) {
            $groups[] = ['label' => 'Facturen', 'items' => Invoice::with('organization')
                ->where(fn ($query) => $query->where('number', 'like', "%{$term}%")->orWhere('subject', 'like', "%{$term}%")->orWhereHas('organization', fn ($query) => $query->where('name', 'like', "%{$term}%")))
                ->latest('id')->limit(self::LIMIT)->get()
                ->map(fn (Invoice $invoice) => ['title' => $invoice->label(), 'subtitle' => $invoice->organization->name.' · '.$invoice->status->label(), 'url' => route('invoices.show', $invoice)])->all()];
        }

        if ($user->can('viewAny', Employee::class)) {
            $groups[] = ['label' => 'Medewerkers', 'items' => Employee::filter(['q' => $term])->limit(self::LIMIT)->get()
                ->map(fn (Employee $employee) => ['title' => $employee->full_name, 'subtitle' => $employee->job_title, 'url' => route('employees.show', $employee)])->all()];
        }

        return response()->json(['groups' => array_values(array_filter($groups, fn (array $group) => $group['items'] !== []))]);
    }
}
