# Words to swap and filler to delete

The checker reads this file. Change the lists here, not in the code.

- A word or phrase in **Filler words** or **Filler phrases** is an error. It blocks the tool call, so nothing is sent or saved.
- A word in **Swap words** is a warning. Use the word in the right column.
- Match is case-insensitive and on whole words. List each form you want to catch.
- The checker never reads code, text in backticks, URLs or quoted text.
- There is no allow-list. If a word is also a normal term in your work, list it only inside a filler phrase.

## Filler words

- delve
- delves
- delving
- tapestry
- testament
- pivotal
- crucial
- seamless
- seamlessly
- comprehensive
- leverage
- leverages
- leveraging
- leveraged
- intricate
- intricacies
- interplay
- showcase
- showcases
- showcasing
- foster
- fosters
- fostering
- bolstered
- garner
- enduring
- vibrant
- meticulous
- meticulously
- multifaceted
- notably
- additionally
- moreover
- furthermore
- holistic
- nuanced
- paramount
- groundbreaking
- embark
- boasts

## Filler phrases

- harness the power
- unlock the potential
- in the realm of
- the evolving landscape
- navigate the complexities
- underscores the importance
- highlights the importance
- elevate the experience
- robust and scalable
- deep dive
- valuable insights
- it's worth noting
- it is worth noting
- it is important to note
- it's important to note
- plays a crucial role
- serves as a
- a testament to
- great question
- i hope this helps
- feel free to
- in summary
- in conclusion
- overall, these changes
- let me know if you
- happy to help
- this commit introduces
- this mr introduces
- this pr introduces
- this ticket aims to
- this document aims to
- this page aims to
- key changes include
- excited to announce
- thrilled to announce
- just wanted to
- wanted to reach out
- finds you well
- do not hesitate to
- don't hesitate to

## Swap words

| Instead of | Write |
|---|---|
| utilise | use |
| utilize | use |
| utilizes | uses |
| make use of | use |
| in order to | to |
| prior to | before |
| subsequent to | after |
| commence | start |
| initiate | start |
| ensure | make sure |
| ensures | makes sure |
| additional | more, extra |
| numerous | many, or the number |
| a large number of | many, or the number |
| approximately | about, or the number |
| in the event that | if |
| due to the fact that | because |
| at this point in time | now, or delete |
| currently | now, or delete |
| with regard to | about |
| in relation to | about |
| is able to | can |
| has the ability to | can |
| sufficient | enough |
| modify | change |
| indicate | show |
| demonstrate | show |
| facilitate | help, let, allow |
| facilitates | helps, lets, allows |
| enable | let, allow |
| enables | lets, allows |
| empower | help, let, allow |
| functionality | feature, or its name |
| enhance | improve or speed up, with the number |
| enhances | improves or speeds up, with the number |
| enhanced | improved or sped up, with the number |
| optimise | improve or speed up, with the number |
| optimize | improve or speed up, with the number |
| streamline | simplify, or name the step you removed |
| robust | name what it handles, such as "retries on 503" |
| significantly | give the number |
| dramatically | give the number |
| going forward | from now on |
| unlock | name the action |
| reach out | write to, ask, call |
| touch base | talk, meet |
| circle back | reply, or give the date |
| at your earliest convenience | by, with the date |
| kindly | please |
| regarding | about |
| as per | as, or name the source |
