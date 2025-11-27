public sealed class Subject
{
    public Guid Id { get; private set; }
    public Guid AccountUserId { get; private set; }
    public string Type { get; private set; } = "self";
    private Subject() {} // EF
    public Subject(Guid id, Guid accountUserId, string type = "self")
    { Id = id; AccountUserId = accountUserId; Type = type; }
}