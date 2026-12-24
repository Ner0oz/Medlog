using Shouldly;
using Xunit;

namespace Medlog.IntegrationTests;

public sealed class InteractionTests(ApiFixture fixture) : ApiTest(fixture)
{
    [Fact]
    public async Task A_known_pair_is_reported_the_first_time_and_from_the_cache()
    {
        for (var i = 0; i < 2; i++)
        {
            var reply = await ReadAsync(await PostAsync("/interactions/check", new { names = new[] { "warfarin", " ASPIRIN " } }));
            var result = reply.GetProperty("results").EnumerateArray().ShouldHaveSingleItem();
            result.GetProperty("severity").GetString().ShouldBe("high");
            result.GetProperty("summary").GetString().ShouldNotBeNullOrEmpty();
        }
    }

    [Fact]
    public async Task Other_names_work_and_unknown_medicines_are_listed()
    {
        var reply = await ReadAsync(await PostAsync("/interactions/check", new { names = new[] { "Panadol", "Warfarin", "Notadrug" } }));
        reply.GetProperty("results").EnumerateArray().ShouldHaveSingleItem().GetProperty("severity").GetString().ShouldBe("moderate");
        reply.GetProperty("notFound").EnumerateArray().ShouldHaveSingleItem().GetString().ShouldBe("Notadrug");
    }

    [Fact]
    public async Task A_pair_without_a_known_interaction_returns_nothing()
    {
        var reply = await ReadAsync(await PostAsync("/interactions/check", new { names = new[] { "Metformin", "Aspirin" } }));
        reply.GetProperty("results").GetArrayLength().ShouldBe(0);
    }
}
