export const runtimeBoxingCode = `int originalNumber = 42;
object boxedNumber = originalNumber;  // boxing
int number = (int)boxedNumber;        // unboxing

number = 100;
Console.WriteLine($"number: {number}");
Console.WriteLine($"boxedNumber: {boxedNumber}");

try
{
    long wrongType = (long)boxedNumber;
    Console.WriteLine(wrongType);
}
catch (InvalidCastException)
{
    Console.WriteLine("InvalidCastException: the box holds an int, not a long");
}`

export const integerBoxCode = `IntegerBox box = 42;    // "boxing"
int number = (int)box;  // "unboxing"

number = 100;
Console.WriteLine($"number: {number}");
Console.WriteLine($"box: {(int)box}");

public sealed class IntegerBox
{
    private readonly int value;

    private IntegerBox(int value)
    {
        this.value = value;
    }

    // Boxing: int -> object on the heap
    public static implicit operator IntegerBox(int value)
    {
        return new IntegerBox(value);
    }

    // Unboxing: object on the heap -> int
    public static explicit operator int(IntegerBox box)
    {
        return box.value;
    }
}`
