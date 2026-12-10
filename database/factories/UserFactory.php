<?php // Generator data palsu (dummy) otomatis untuk pengujian model User beserta password dan role.

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'username' => fake()->unique()->userName(),
            'email' => fake()->unique()->safeEmail(),
            'password' => Hash::make('password123'),
            'role' => 'user',
        ];
    }

    // State tambahan untuk membuat akun dummy dengan role creator.
    public function creator(): static
    {
        return $this->state(fn () => ['role' => 'creator']);
    }
}
